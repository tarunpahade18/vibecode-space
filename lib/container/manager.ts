import Dockerode from "dockerode";

const docker = new Dockerode({ socketPath: process.env.DOCKER_SOCKET || "/var/run/docker.sock" });

const BASE_IMAGE = "node:20-slim";
const CONTAINER_PREFIX = "devin-agent";
const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

export interface ContainerInfo {
  id: string;
  dockerId: string;
  status: "creating" | "running" | "stopped" | "error";
  workspacePath: string;
  createdAt: Date;
}

const activeContainers = new Map<string, { dockerId: string; timer: NodeJS.Timeout }>();

export async function createContainer(sessionId: string): Promise<ContainerInfo> {
  const containerName = `${CONTAINER_PREFIX}-${sessionId}`;

  // Ensure base image exists
  try {
    await docker.getImage(BASE_IMAGE).inspect();
  } catch {
    console.log(`Pulling base image ${BASE_IMAGE}...`);
    await docker.pull(BASE_IMAGE);
  }

  const container = await docker.createContainer({
    Image: BASE_IMAGE,
    name: containerName,
    WorkingDir: "/workspace",
    Env: [
      "DEBIAN_FRONTEND=noninteractive",
      "NODE_ENV=development",
      `SESSION_ID=${sessionId}`,
    ],
    HostConfig: {
      Memory: 2 * 1024 * 1024 * 1024, // 2GB RAM limit
      CpuPeriod: 100000,
      CpuQuota: 100000, // 1 CPU core
      Binds: [
        `/tmp/devin-workspace-${sessionId}:/workspace`,
      ],
      PortBindings: {},
      AutoRemove: false,
    },
    Cmd: ["sleep", "infinity"],
    Labels: {
      "devin.agent": "true",
      "devin.session": sessionId,
    },
  });

  await container.start();

  // Install basic tools in the container
  const exec = await container.exec({
    Cmd: ["/bin/bash", "-c", "apt-get update && apt-get install -y git curl wget build-essential && npm install -g pnpm yarn"],
    AttachStdout: true,
    AttachStderr: true,
  });

  await new Promise<void>((resolve) => {
    exec.start({}, async (err) => {
      if (err) console.warn("Setup warning:", err);
      resolve();
    });
  });

  // Set idle timeout
  const timer = setTimeout(async () => {
    console.log(`Container ${containerName} idle timeout, stopping...`);
    await destroyContainer(sessionId);
  }, IDLE_TIMEOUT_MS);

  activeContainers.set(sessionId, { dockerId: container.id, timer });

  return {
    id: sessionId,
    dockerId: container.id,
    status: "running",
    workspacePath: "/workspace",
    createdAt: new Date(),
  };
}

export async function destroyContainer(sessionId: string): Promise<void> {
  const info = activeContainers.get(sessionId);
  if (!info) return;

  clearTimeout(info.timer);
  activeContainers.delete(sessionId);

  try {
    const container = docker.getContainer(info.dockerId);
    await container.stop({ t: 5 });
    await container.remove({ force: true });
  } catch (err) {
    console.warn(`Failed to destroy container ${sessionId}:`, err);
  }
}

export async function getContainer(sessionId: string): Promise<Dockerode.Container | null> {
  const info = activeContainers.get(sessionId);
  if (!info) return null;

  try {
    const container = docker.getContainer(info.dockerId);
    await container.inspect();
    return container;
  } catch {
    activeContainers.delete(sessionId);
    return null;
  }
}

export async function execInContainer(
  sessionId: string,
  command: string,
  options: { workdir?: string; timeout?: number } = {},
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const container = await getContainer(sessionId);
  if (!container) {
    throw new Error(`Container ${sessionId} not found or not running`);
  }

  const { workdir = "/workspace", timeout = 60000 } = options;

  const exec = await container.exec({
    Cmd: ["/bin/bash", "-c", command],
    WorkingDir: workdir,
    AttachStdout: true,
    AttachStderr: true,
    Tty: false,
  });

  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error(`Command timed out after ${timeout}ms`));
    }, timeout);

    let stdout = "";
    let stderr = "";

    exec.start({}, async (err, stream) => {
      if (err) {
        clearTimeout(timeoutId);
        reject(err);
        return;
      }

      if (!stream) {
        clearTimeout(timeoutId);
        reject(new Error("No stream returned from exec.start"));
        return;
      }

      stream.on("data", (chunk: Buffer) => {
        const str = chunk.toString();
        // Docker multiplexed streams: first byte indicates stream type
        if (chunk[0] === 1) {
          stdout += str.slice(8);
        } else if (chunk[0] === 2) {
          stderr += str.slice(8);
        } else {
          stdout += str;
        }
      });

      stream.on("end", async () => {
        clearTimeout(timeoutId);
        try {
          const inspect = await exec.inspect();
          resolve({
            stdout,
            stderr,
            exitCode: inspect.ExitCode ?? 1,
          });
        } catch {
          resolve({ stdout, stderr, exitCode: 1 });
        }
      });
    });
  });
}

export async function listContainers(): Promise<ContainerInfo[]> {
  const containers = await docker.listContainers({
    filters: { label: ["devin.agent=true"] },
  });

  return containers.map((c) => ({
    id: c.Labels["devin.session"] ?? c.Id.slice(0, 12),
    dockerId: c.Id,
    status: c.State === "running" ? "running" : "stopped",
    workspacePath: "/workspace",
    createdAt: new Date(c.Created * 1000),
  }));
}

export function resetIdleTimer(sessionId: string): void {
  const info = activeContainers.get(sessionId);
  if (!info) return;

  clearTimeout(info.timer);
  info.timer = setTimeout(async () => {
    console.log(`Container ${sessionId} idle timeout, stopping...`);
    await destroyContainer(sessionId);
  }, IDLE_TIMEOUT_MS);
}

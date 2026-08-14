import { WebSocket } from "ws";
import Dockerode from "dockerode";

const docker = new Dockerode({ socketPath: process.env.DOCKER_SOCKET || "/var/run/docker.sock" });

export interface TerminalSession {
  ws: WebSocket;
  exec: Dockerode.Exec;
  stream: NodeJS.ReadWriteStream;
}

const terminalSessions = new Map<string, TerminalSession>();

export async function attachTerminal(
  sessionId: string,
  ws: WebSocket,
): Promise<void> {
  const containerName = `devin-agent-${sessionId}`;

  let container: Dockerode.Container;
  try {
    container = docker.getContainer(containerName);
    await container.inspect();
  } catch {
    ws.send(JSON.stringify({ type: "error", message: "Container not found" }));
    ws.close();
    return;
  }

  const exec = await container.exec({
    Cmd: ["/bin/bash"],
    AttachStdin: true,
    AttachStdout: true,
    AttachStderr: true,
    Tty: true,
    WorkingDir: "/workspace",
  });

  const stream = await exec.start({
    hty: true,
    stdin: true,
    stdout: true,
    stderr: true,
  });

  const session: TerminalSession = { ws, exec, stream };
  terminalSessions.set(sessionId, session);

  // Pipe Docker stream to WebSocket
  stream.on("data", (chunk: Buffer) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(chunk);
    }
  });

  stream.on("end", () => {
    terminalSessions.delete(sessionId);
    if (ws.readyState === WebSocket.OPEN) {
      ws.close();
    }
  });

  // Pipe WebSocket to Docker stream
  ws.on("message", (data) => {
    const msg = data.toString();
    try {
      const parsed = JSON.parse(msg);
      if (parsed.type === "resize") {
        // Handle resize via exec resize
        exec.resize({
          Width: parsed.cols,
          Height: parsed.rows,
        }).catch(() => {});
        return;
      }
    } catch {
      // Not JSON, treat as terminal input
    }
    stream.write(data);
  });

  ws.on("close", () => {
    stream.end();
    terminalSessions.delete(sessionId);
  });
}

export function getTerminalSession(sessionId: string): TerminalSession | undefined {
  return terminalSessions.get(sessionId);
}

export function closeTerminal(sessionId: string): void {
  const session = terminalSessions.get(sessionId);
  if (session) {
    session.stream.end();
    terminalSessions.delete(sessionId);
  }
}

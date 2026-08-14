import { getPrisma } from "@/lib/prisma";
import { encrypt, decrypt } from "@/lib/crypto";

export async function getProjectEnvVars(projectId: string) {
  const prisma = getPrisma();
  const vars = await prisma.projectEnvVar.findMany({
    where: { projectId },
    orderBy: { key: "asc" },
  });
  return vars.map((v) => ({
    ...v,
    value: decrypt(v.value),
  }));
}

export async function getProjectEnvVarsSafe(projectId: string) {
  const prisma = getPrisma();
  const vars = await prisma.projectEnvVar.findMany({
    where: { projectId },
    orderBy: { key: "asc" },
  });
  return vars.map((v) => ({
    id: v.id,
    key: v.key,
    description: v.description,
    isSecret: v.isSecret,
    value: v.isSecret ? "••••••••" : decrypt(v.value),
  }));
}

export async function setProjectEnvVar(data: {
  projectId: string;
  key: string;
  value: string;
  description?: string;
  isSecret?: boolean;
}) {
  const prisma = getPrisma();
  const encryptedValue = encrypt(data.value);
  return prisma.projectEnvVar.upsert({
    where: { projectId_key: { projectId: data.projectId, key: data.key } },
    update: {
      value: encryptedValue,
      description: data.description,
      isSecret: data.isSecret ?? true,
    },
    create: {
      projectId: data.projectId,
      key: data.key,
      value: encryptedValue,
      description: data.description,
      isSecret: data.isSecret ?? true,
    },
  });
}

export async function deleteProjectEnvVar(projectId: string, key: string) {
  const prisma = getPrisma();
  return prisma.projectEnvVar.deleteMany({
    where: { projectId, key },
  });
}

export async function getEnvVarsAsContext(projectId: string) {
  const vars = await getProjectEnvVars(projectId);
  return vars
    .map((v) => `${v.key}=${v.value}`)
    .join("\n");
}

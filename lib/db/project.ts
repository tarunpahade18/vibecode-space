import { getPrisma } from "@/lib/prisma";

export async function getUserProjects(userId: string) {
  const prisma = getPrisma();
  return prisma.project.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { envVars: true, chats: true } } },
  });
}

export async function getProjectById(projectId: string, userId: string) {
  const prisma = getPrisma();
  return prisma.project.findFirst({
    where: { id: projectId, userId },
    include: { envVars: true },
  });
}

export async function createProject(data: {
  userId: string;
  name: string;
  description?: string;
  framework?: string;
}) {
  const prisma = getPrisma();
  return prisma.project.create({ data });
}

export async function updateProject(
  projectId: string,
  userId: string,
  data: { name?: string; description?: string; framework?: string },
) {
  const prisma = getPrisma();
  return prisma.project.updateMany({
    where: { id: projectId, userId },
    data,
  });
}

export async function deleteProject(projectId: string, userId: string) {
  const prisma = getPrisma();
  return prisma.project.deleteMany({
    where: { id: projectId, userId },
  });
}

export async function getProjectWithEnvVars(projectId: string) {
  const prisma = getPrisma();
  return prisma.project.findUnique({
    where: { id: projectId },
    include: { envVars: true },
  });
}

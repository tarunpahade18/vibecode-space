import { getPrisma } from "@/lib/prisma";

export async function getOrCreateUser(data: {
  clerkId: string;
  email: string;
  name?: string;
  avatarUrl?: string;
}) {
  const prisma = getPrisma();
  const existing = await prisma.user.findUnique({
    where: { clerkId: data.clerkId },
  });
  if (existing) return existing;
  return prisma.user.create({ data });
}

export async function getUserByApiKey(apiKey: string) {
  const prisma = getPrisma();
  return prisma.user.findUnique({ where: { apiKey } });
}

export async function getUserById(id: string) {
  const prisma = getPrisma();
  return prisma.user.findUnique({ where: { id } });
}

export async function getOrCreateUserByApiKey(apiKey: string) {
  const prisma = getPrisma();
  const existing = await prisma.user.findUnique({
    where: { apiKey },
  });
  if (existing) return existing;
  return prisma.user.create({
    data: {
      apiKey,
      email: `user+${apiKey.slice(0, 16)}@localhost`,
    },
  });
}

export async function updateUser(
  id: string,
  data: { name?: string; avatarUrl?: string; email?: string },
) {
  const prisma = getPrisma();
  return prisma.user.update({ where: { id }, data });
}
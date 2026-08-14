import { getPrisma } from "@/lib/prisma";

export async function getUserByClerkId(clerkId: string) {
  const prisma = getPrisma();
  return prisma.user.findUnique({ where: { clerkId } });
}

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

export async function updateUser(
  clerkId: string,
  data: { name?: string; avatarUrl?: string; email?: string },
) {
  const prisma = getPrisma();
  return prisma.user.update({ where: { clerkId }, data });
}

import { getPrisma } from "@/lib/prisma";

export function generateApiKey(size = 32): string {
  const alphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return "vk_" + Array.from(bytes, (byte) => alphabet[byte % 62]).join("");
}

export async function getOrCreateApiKey(userId: string) {
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    throw new Error("User not found");
  }

  if (user.apiKey) {
    return user.apiKey;
  }

  const apiKey = generateApiKey();
  await prisma.user.update({
    where: { id: userId },
    data: { apiKey },
  });

  return apiKey;
}

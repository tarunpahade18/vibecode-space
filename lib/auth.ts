import { NextRequest } from "next/server";
import { auth as clerkAuth } from "@clerk/nextjs/server";
import { getOrCreateUser } from "./db/user";
import { getPrisma } from "./prisma";

const AUTO_CREATE_USERS = process.env.AUTO_CREATE_USERS !== "false";

function generateApiKey(size = 32): string {
  const alphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return "vk_" + Array.from(bytes, (byte) => alphabet[byte % 62]).join("");
}

function extractToken(request: NextRequest): string | null {
  const auth = request.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) {
    return auth.slice(7).trim();
  }

  const headerUserId = request.headers.get("x-user-id");
  if (headerUserId) {
    return headerUserId;
  }

  // URL-based auth for clients that only accept a URL (for example MCP
  // directories that do not support custom headers).
  const urlKey =
    request.nextUrl.searchParams.get("key") ??
    request.nextUrl.searchParams.get("apiKey");

  return urlKey?.trim() || null;
}

export async function getCurrentUser(request: NextRequest) {
  const { userId } = await clerkAuth();
  if (userId) {
    return getOrCreateUser({ clerkId: userId, email: "" });
  }

  // Mobile clients authenticate with an API key instead of a Clerk session.
  const token = extractToken(request);
  if (!token) return null;

  const prisma = getPrisma();

  let user = await prisma.user.findFirst({
    where: {
      OR: [{ apiKey: token }, { clerkId: token }],
    },
  });

  if (!user && AUTO_CREATE_USERS) {
    user = await prisma.user.create({
      data: {
        apiKey: token.startsWith("vk_") ? token : generateApiKey(),
        clerkId: token.startsWith("vk_") ? undefined : token,
        email: `user+${token.slice(0, 16)}@localhost`,
      },
    });
  }

  return user;
}

export async function requireAuth(request: NextRequest) {
  const user = await getCurrentUser(request);
  if (user) return { user, response: undefined };

  return {
    user: undefined,
    response: new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { "Content-Type": "application/json" } },
    ),
  };
}

export async function getOrCreateUserByToken(token: string) {
  const prisma = getPrisma();
  const existing = await prisma.user.findFirst({
    where: { OR: [{ apiKey: token }, { clerkId: token }] },
  });
  if (existing) return existing;

  return prisma.user.create({
    data: {
      apiKey: token.startsWith("vk_") ? token : generateApiKey(),
      clerkId: token.startsWith("vk_") ? undefined : token,
      email: `user+${token.slice(0, 16)}@localhost`,
    },
  });
}

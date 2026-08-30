import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

const requestSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
});

function createId(size = 16) {
  const alphabet =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-";
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte & 63]).join("");
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { user, response } = await requireAuth(request);
  if (response) return response;

  const { id: chatId } = await params;
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const { role, content } = parsed.data;

  const prisma = getPrisma();

  const chat = await prisma.chat.findFirst({
    where: {
      id: chatId,
      OR: [
        { project: { userId: user.id } },
        { projectId: null },
      ],
    },
  });
  if (!chat) {
    return NextResponse.json({ error: "Chat not found" }, { status: 404 });
  }

  const lastMessage = await prisma.message.findFirst({
    where: { chatId },
    orderBy: { position: "desc" },
  });
  const position = (lastMessage?.position ?? -1) + 1;
  const messageId = createId();

  await prisma.message.create({
    data: {
      id: messageId,
      chatId,
      role,
      content,
      position,
    },
  });

  return NextResponse.json({ messageId, position });
}

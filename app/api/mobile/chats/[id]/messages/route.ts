import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { user, response } = await requireAuth(request);
  if (response) return response;

  const { id } = await params;
  const prisma = getPrisma();

  const chat = await prisma.chat.findFirst({
    where: {
      id,
      OR: [
        { project: { userId: user.id } },
        { projectId: null },
      ],
    },
    include: {
      messages: { orderBy: { position: "asc" } },
    },
  });

  if (!chat) {
    return NextResponse.json({ error: "Chat not found" }, { status: 404 });
  }

  return NextResponse.json({ chat, messages: chat.messages });
}

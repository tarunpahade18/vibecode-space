import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { buildProductionCodingPrompt } from "@/lib/prompt-config";
import { FRAMEWORK_SUPPORTS_PREVIEW } from "@/lib/framework-prompts";
import { createLocalChatTitle } from "@/lib/chat-title";
import type { Framework } from "@/lib/framework-prompts";

function createId(size = 16) {
  const alphabet =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-";
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte & 63]).join("");
}

export async function POST(request: NextRequest) {
  const { user, response } = await requireAuth(request);
  if (response) return response;

  const body = await request.json().catch(() => null);
  if (!body || typeof body.prompt !== "string" || !body.prompt.trim()) {
    return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
  }

  const prisma = getPrisma();

  const projectId = body.projectId as string | undefined;
  if (projectId) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId: user.id },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
  }

  const framework: Framework = body.framework || "react";
  const chatId = createId();
  const lastMessageId = createId();

  await prisma.chat.create({
    data: {
      id: chatId,
      model: body.model || "anthropic/claude-3.7-sonnet",
      quality: "low",
      prompt: body.prompt.trim(),
      title: createLocalChatTitle(body.prompt.trim()),
      shadcn: true,
      framework,
      supportsPreview: FRAMEWORK_SUPPORTS_PREVIEW[framework],
      projectId,
      messages: {
        create: [
          {
            id: createId(),
            role: "system",
            content: buildProductionCodingPrompt(framework),
            position: 0,
          },
          {
            id: lastMessageId,
            role: "user",
            content: body.prompt.trim(),
            position: 1,
          },
        ],
      },
    },
  });

  return NextResponse.json({ chatId, lastMessageId });
}

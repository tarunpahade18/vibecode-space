import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { createOpenRouterStream, collectStreamText } from "@/lib/ai";
import { resolveModel } from "@/lib/constants";

const requestSchema = z.object({
  messageId: z.string().min(1),
  model: z.string().min(1),
});

function createId(size = 16) {
  const alphabet =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-";
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte & 63]).join("");
}

function optimizeMessagesForTokens(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
) {
  const assistantIndices: number[] = [];
  for (
    let i = messages.length - 1;
    i >= 0 && assistantIndices.length < 2;
    i--
  ) {
    if (messages[i].role === "assistant") {
      assistantIndices.push(i);
    }
  }
  return messages.map((msg, index) => {
    if (msg.role === "assistant" && !assistantIndices.includes(index)) {
      const stripped = msg.content.replace(/```[\s\S]*?```/g, "").trim();
      return { ...msg, content: stripped || "[code omitted]" };
    }
    return msg;
  });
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
    return new Response("Invalid request", { status: 400 });
  }
  const { messageId, model } = parsed.data;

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
    return new Response("Chat not found", { status: 404 });
  }

  const message = await prisma.message.findUnique({
    where: { id: messageId },
  });
  if (!message || message.chatId !== chatId) {
    return new Response("Message not found", { status: 404 });
  }

  const messagesRes = await prisma.message.findMany({
    where: { chatId, position: { lte: message.position } },
    orderBy: { position: "asc" },
  });

  let messages = z
    .array(
      z.object({
        role: z.enum(["system", "user", "assistant"]),
        content: z.string(),
      }),
    )
    .parse(messagesRes);

  messages = optimizeMessagesForTokens(messages);
  if (messages.length > 10) {
    messages = [messages[0], messages[1], messages[2], ...messages.slice(-7)];
  }

  const inputMessages = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const resolvedModel = resolveModel(model);

  try {
    const stream = createOpenRouterStream({
      model: resolvedModel,
      messages: inputMessages,
      temperature: 0.4,
      max_tokens: 20000,
    });

    // Tee the stream: one for the response, one for collecting text
    const [responseStream, collectStream] = stream.tee();

    // Save assistant message once collected (fire and forget)
    collectStreamText(collectStream).then(async (finalText) => {
      try {
        const lastPosition =
          (await prisma.message.findFirst({
            where: { chatId },
            orderBy: { position: "desc" },
          }))?.position ?? 0;
        await prisma.message.create({
          data: {
            id: createId(),
            chatId,
            role: "assistant",
            content: finalText || "",
            position: lastPosition + 1,
          },
        });
      } catch (err) {
        console.error("Failed to save assistant message:", err);
      }
    });

    return new Response(responseStream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Stream error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to start stream" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}

export const runtime = "nodejs";
export const maxDuration = 300;

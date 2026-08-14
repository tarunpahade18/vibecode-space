import { getPrisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export type PromptMessageData = {
  role: "user" | "assistant" | "question";
  content: string;
  options?: Array<{ label: string; value: string }>;
  answer?: string;
  metadata?: Record<string, unknown>;
};

export async function createPromptGuide(data: {
  userId: string;
  projectId?: string;
  title?: string;
}) {
  const prisma = getPrisma();
  return prisma.promptGuide.create({
    data: {
      userId: data.userId,
      projectId: data.projectId,
      title: data.title,
    },
  });
}

export async function getPromptGuide(guideId: string) {
  const prisma = getPrisma();
  return prisma.promptGuide.findUnique({
    where: { id: guideId },
    include: { messages: { orderBy: { position: "asc" } } },
  });
}

export async function getUserPromptGuides(userId: string) {
  const prisma = getPrisma();
  return prisma.promptGuide.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: { project: true },
  });
}

export async function addPromptMessage(
  guideId: string,
  data: PromptMessageData,
) {
  const prisma = getPrisma();
  const maxPos = await prisma.promptMessage.aggregate({
    where: { guideId },
    _max: { position: true },
  });
  const nextPos = (maxPos._max.position ?? -1) + 1;

  return prisma.promptMessage.create({
    data: {
      guideId,
      role: data.role,
      content: data.content,
      options: data.options as unknown as Prisma.InputJsonValue,
      answer: data.answer,
      metadata: data.metadata as unknown as Prisma.InputJsonValue,
      position: nextPos,
    },
  });
}

export async function updatePromptMessage(
  messageId: string,
  data: { answer?: string; metadata?: Record<string, unknown> },
) {
  const prisma = getPrisma();
  return prisma.promptMessage.update({
    where: { id: messageId },
    data: {
      answer: data.answer,
      metadata: data.metadata as unknown as Prisma.InputJsonValue,
    },
  });
}

export async function completePromptGuide(
  guideId: string,
  context: Record<string, unknown>,
) {
  const prisma = getPrisma();
  return prisma.promptGuide.update({
    where: { id: guideId },
    data: {
      status: "completed",
      context: context as unknown as Prisma.InputJsonValue,
    },
  });
}

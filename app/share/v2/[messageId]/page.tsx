import CodeRunner from "@/components/code-runner";
import { getPrisma } from "@/lib/prisma";
import { extractAllCodeBlocks } from "@/lib/utils";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ messageId: string }>;
}): Promise<Metadata> {
  let { messageId } = await params;
  const message = await getMessage(messageId);
  if (!message) {
    notFound();
  }

  let title = message.chat.title;
  let searchParams = new URLSearchParams();
  searchParams.set("prompt", title);

  return {
    title,
    description: `An app generated on LlamaCoder.io: ${title}`,
    openGraph: {
      images: [`/api/og?${searchParams}`],
    },
    twitter: {
      card: "summary_large_image",
      images: [`/api/og?${searchParams}`],
      title,
    },
  };
}

export default async function SharePage({
  params,
}: {
  params: Promise<{ messageId: string }>;
}) {
  const { messageId } = await params;

  const prisma = getPrisma();
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message) {
    notFound();
  }

  const storedFiles = normalizeMessageFiles(message.files);
  const files =
    storedFiles.length > 0
      ? storedFiles
      : extractAllCodeBlocks(message.content).map((f) => ({
          path: f.path,
          content: f.code,
        }));

  if (files.length === 0) {
    notFound();
  }

  return (
    <div className="flex h-full w-full grow flex-col">
      <div className="flex h-full grow items-center justify-center">
        <CodeRunner files={files} />
      </div>
    </div>
  );
}

function normalizeMessageFiles(
  value: unknown,
): Array<{ path: string; content: string }> {
  if (!Array.isArray(value)) return [];

  return value.flatMap((file) => {
    if (!file || typeof file !== "object") return [];

    const record = file as Record<string, unknown>;
    const path =
      typeof record.path === "string"
        ? record.path
        : typeof record.filename === "string"
          ? record.filename
          : null;
    const content =
      typeof record.content === "string"
        ? record.content
        : typeof record.code === "string"
          ? record.code
          : null;

    return path && content ? [{ path, content }] : [];
  });
}

const getMessage = cache(async (messageId: string) => {
  const prisma = getPrisma();
  return prisma.message.findUnique({
    where: {
      id: messageId,
    },
    include: {
      chat: true,
    },
  });
});

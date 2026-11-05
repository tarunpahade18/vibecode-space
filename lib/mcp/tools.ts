import { createLocalChatTitle } from "@/lib/chat-title";
import { createProject, getUserProjects } from "@/lib/db/project";
import {
  FRAMEWORK_SUPPORTS_PREVIEW,
  type Framework,
} from "@/lib/framework-prompts";
import { generateApp } from "@/lib/generation";
import { getPrisma } from "@/lib/prisma";

export class McpToolError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "McpToolError";
    this.status = status;
  }
}

export type McpFile = {
  path: string;
  content: string;
};

const DEFAULT_MODEL = "nvidia/nemotron-3-ultra-550b-a55b";
const MAX_FILES = 50;
const MAX_FILE_CHARS = 500_000;
const FRAMEWORKS = new Set<Framework>([
  "react",
  "nextjs",
  "astro",
  "react-native",
]);

function createId(size = 16) {
  const alphabet =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-";
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte & 63]).join("");
}

export function getMcpBaseUrl() {
  const configured =
    process.env.PLUGIN_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim();

  return (configured || "https://www.vibecodeai.space").replace(/\/+$/, "");
}

export function getPreviewUrl(messageId: string) {
  return `${getMcpBaseUrl()}/share/v2/${messageId}`;
}

function sanitizeFiles(input: unknown): McpFile[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new McpToolError("files must be a non-empty array.");
  }

  if (input.length > MAX_FILES) {
    throw new McpToolError(`At most ${MAX_FILES} files are allowed.`);
  }

  const seen = new Set<string>();

  return input.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new McpToolError(`files[${index}] must be an object.`);
    }

    const path =
      typeof (item as { path?: unknown }).path === "string"
        ? (item as { path: string }).path.trim()
        : "";
    const content =
      typeof (item as { content?: unknown }).content === "string"
        ? (item as { content: string }).content
        : "";

    if (!path || !content) {
      throw new McpToolError(
        `files[${index}] must include a non-empty path and content.`,
      );
    }

    if (
      path.startsWith("/") ||
      path.includes("..") ||
      path.includes("\\")
    ) {
      throw new McpToolError(`files[${index}].path is unsafe: ${path}`);
    }

    if (content.length > MAX_FILE_CHARS) {
      throw new McpToolError(`files[${index}] is too large.`);
    }

    if (seen.has(path)) {
      throw new McpToolError(`Duplicate file path: ${path}`);
    }

    seen.add(path);
    return { path, content };
  });
}

function languageFor(path: string) {
  const extension = path.split(".").pop()?.toLowerCase();

  switch (extension) {
    case "tsx":
    case "ts":
    case "jsx":
    case "js":
    case "css":
    case "json":
    case "html":
    case "md":
      return extension;
    default:
      return "text";
  }
}

function filesToMarkdown(files: McpFile[]) {
  const fence = "```";

  return files
    .map(
      (file) =>
        `${fence}${languageFor(file.path)}{path=${file.path}}\n${file.content}\n${fence}`,
    )
    .join("\n\n");
}

async function resolveProject(
  userId: string,
  projectId: string | undefined,
  title: string,
  prompt: string,
) {
  const prisma = getPrisma();

  if (projectId?.trim()) {
    const project = await prisma.project.findFirst({
      where: { id: projectId.trim(), userId },
    });

    if (!project) {
      throw new McpToolError("Project not found", 404);
    }

    return project;
  }

  return createProject({
    userId,
    name: title || createLocalChatTitle(prompt || "MCP App"),
    description: "Created through the Vibecode MCP server.",
    framework: "react",
  });
}

export async function listProjects(userId: string) {
  return getUserProjects(userId);
}

export async function createProjectTool(
  userId: string,
  args: { name?: string; description?: string; framework?: string },
) {
  const name = args.name?.trim();

  if (!name) {
    throw new McpToolError("name is required.");
  }

  const framework = FRAMEWORKS.has(args.framework as Framework)
    ? (args.framework as Framework)
    : "react";

  return createProject({
    userId,
    name,
    description: args.description?.trim() || undefined,
    framework,
  });
}

export async function listChats(userId: string, projectId: string) {
  const prisma = getPrisma();

  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
  });

  if (!project) {
    throw new McpToolError("Project not found", 404);
  }

  const chats = await prisma.chat.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { messages: true } },
    },
  });

  return chats.map((chat) => ({
    id: chat.id,
    title: chat.title,
    prompt: chat.prompt,
    model: chat.model,
    framework: chat.framework,
    supportsPreview: chat.supportsPreview,
    createdAt: chat.createdAt,
    messageCount: chat._count.messages,
  }));
}

export async function getChat(userId: string, chatId: string) {
  const prisma = getPrisma();

  const chat = await prisma.chat.findFirst({
    where: {
      id: chatId,
      project: { userId },
    },
    include: {
      messages: { orderBy: { position: "asc" } },
    },
  });

  if (!chat) {
    throw new McpToolError("Chat not found", 404);
  }

  return chat;
}

export async function saveApp(
  userId: string,
  args: {
    title?: string;
    prompt?: string;
    projectId?: string;
    files: unknown;
  },
) {
  const files = sanitizeFiles(args.files);
  const prompt =
    args.prompt?.trim() || args.title?.trim() || "Saved through MCP";
  const title = args.title?.trim() || createLocalChatTitle(prompt);
  const project = await resolveProject(
    userId,
    args.projectId,
    title,
    prompt,
  );

  const prisma = getPrisma();
  const chatId = createId();
  const messageId = createId();
  const content = filesToMarkdown(files);

  await prisma.chat.create({
    data: {
      id: chatId,
      model: "mcp",
      quality: "low",
      prompt,
      title,
      shadcn: true,
      framework: "react",
      supportsPreview: FRAMEWORK_SUPPORTS_PREVIEW.react,
      projectId: project.id,
      messages: {
        create: [
          {
            id: createId(),
            role: "system",
            content: "App saved through the Vibecode MCP server.",
            position: 0,
          },
          {
            id: createId(),
            role: "user",
            content: prompt,
            position: 1,
          },
          {
            id: messageId,
            role: "assistant",
            content,
            files: JSON.parse(JSON.stringify(files)),
            position: 2,
          },
        ],
      },
    },
  });

  return {
    chatId,
    messageId,
    projectId: project.id,
    title,
    files,
    previewUrl: getPreviewUrl(messageId),
  };
}

export async function publishApp(userId: string, messageId: string) {
  const prisma = getPrisma();

  const message = await prisma.message.findFirst({
    where: {
      id: messageId,
      chat: { project: { userId } },
    },
    select: { id: true, chatId: true },
  });

  if (!message) {
    throw new McpToolError("App not found", 404);
  }

  return {
    messageId: message.id,
    chatId: message.chatId,
    previewUrl: getPreviewUrl(message.id),
  };
}

export async function generateAndSave(
  userId: string,
  args: {
    prompt?: string;
    projectId?: string;
    model?: string;
    title?: string;
  },
) {
  const prompt = args.prompt?.trim();

  if (!prompt) {
    throw new McpToolError("prompt is required.");
  }

  const model = args.model?.trim() || DEFAULT_MODEL;
  const result = await generateApp(prompt, model, {
    promptVersion: "minimal-v1",
    archMode: "inline",
  });

  if (!result.files.length) {
    throw new McpToolError(
      "The model did not return any usable files. Try a more specific prompt.",
    );
  }

  const saved = await saveApp(userId, {
    title: args.title,
    prompt,
    projectId: args.projectId,
    files: result.files,
  });

  return {
    ...saved,
    generation: {
      model,
      fileCount: result.files.length,
      timing: result.timing,
    },
  };
}

import { NextRequest, NextResponse } from "next/server";

import { requireAuth } from "@/lib/auth";
import { MCP_TOOL_SCHEMAS } from "@/lib/mcp/schemas";
import {
  createProjectTool,
  generateAndSave,
  getChat,
  getMcpBaseUrl,
  listChats,
  listProjects,
  McpToolError,
  publishApp,
  saveApp,
} from "@/lib/mcp/tools";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

type JsonRpcRequest = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, mcp-session-id",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id",
};

function rpcResult(id: JsonRpcRequest["id"], result: unknown) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function rpcError(id: JsonRpcRequest["id"], code: number, message: string) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

function toolResult(data: unknown) {
  return {
    content: [
      {
        type: "text",
        text:
          typeof data === "string" ? data : JSON.stringify(data, null, 2),
      },
    ],
    structuredContent: data,
    isError: false,
  };
}

function toolError(message: string) {
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}

async function callTool(
  userId: string,
  name: string,
  args: Record<string, unknown>,
) {
  switch (name) {
    case "list_projects":
      return toolResult(await listProjects(userId));
    case "create_project":
      return toolResult(
        await createProjectTool(userId, {
          name: args.name as string | undefined,
          description: args.description as string | undefined,
          framework: args.framework as string | undefined,
        }),
      );
    case "list_chats":
      return toolResult(
        await listChats(userId, args.projectId as string),
      );
    case "get_chat":
      return toolResult(await getChat(userId, args.chatId as string));
    case "save_app":
      return toolResult(
        await saveApp(userId, {
          title: args.title as string | undefined,
          prompt: args.prompt as string | undefined,
          projectId: args.projectId as string | undefined,
          files: args.files,
        }),
      );
    case "publish_app":
      return toolResult(
        await publishApp(userId, args.messageId as string),
      );
    case "generate_app":
      return toolResult(
        await generateAndSave(userId, {
          prompt: args.prompt as string | undefined,
          projectId: args.projectId as string | undefined,
          model: args.model as string | undefined,
          title: args.title as string | undefined,
        }),
      );
    default:
      throw new McpToolError(`Unknown tool: ${name}`, 404);
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      name: "vibecode-space",
      transport: "streamable-http",
      message:
        "MCP endpoint is live. Send JSON-RPC 2.0 requests with POST.",
    },
    { status: 200, headers: CORS_HEADERS },
  );
}

export async function POST(request: NextRequest) {
  const { user } = await requireAuth(request);

  if (!user) {
    const baseUrl = getMcpBaseUrl();

    return NextResponse.json(rpcError(null, -32001, "Unauthorized"), {
      status: 401,
      headers: {
        ...CORS_HEADERS,
        "WWW-Authenticate": `Bearer resource_metadata="${baseUrl}/.well-known/oauth-protected-resource"`,
      },
    });
  }

  let body: JsonRpcRequest;

  try {
    body = (await request.json()) as JsonRpcRequest;
  } catch {
    return NextResponse.json(rpcError(null, -32700, "Parse error"), {
      status: 400,
      headers: CORS_HEADERS,
    });
  }

  const { id, method, params } = body;

  if (!method) {
    return NextResponse.json(rpcError(id, -32600, "Invalid request"), {
      status: 400,
      headers: CORS_HEADERS,
    });
  }

  if (id === undefined) {
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
  }

  try {
    switch (method) {
      case "initialize":
        return NextResponse.json(
          rpcResult(id, {
            protocolVersion:
              (params?.protocolVersion as string | undefined) ?? "2025-06-18",
            capabilities: { tools: {} },
            serverInfo: {
              name: "vibecode-space",
              version: "1.0.0",
            },
          }),
          { headers: CORS_HEADERS },
        );
      case "ping":
        return NextResponse.json(rpcResult(id, {}), {
          headers: CORS_HEADERS,
        });
      case "tools/list":
        return NextResponse.json(
          rpcResult(id, { tools: MCP_TOOL_SCHEMAS }),
          { headers: CORS_HEADERS },
        );
      case "tools/call": {
        const name = params?.name as string | undefined;
        const args = (params?.arguments ?? {}) as Record<string, unknown>;

        if (!name) {
          return NextResponse.json(
            rpcError(id, -32602, "Tool name is required"),
            { status: 400, headers: CORS_HEADERS },
          );
        }

        try {
          const result = await callTool(user.id, name, args);
          return NextResponse.json(rpcResult(id, result), {
            headers: CORS_HEADERS,
          });
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Tool execution failed.";
          return NextResponse.json(rpcResult(id, toolError(message)), {
            headers: CORS_HEADERS,
          });
        }
      }
      case "resources/list":
        return NextResponse.json(rpcResult(id, { resources: [] }), {
          headers: CORS_HEADERS,
        });
      case "prompts/list":
        return NextResponse.json(rpcResult(id, { prompts: [] }), {
          headers: CORS_HEADERS,
        });
      case "logging/setLevel":
        return NextResponse.json(rpcResult(id, {}), {
          headers: CORS_HEADERS,
        });
      default:
        return NextResponse.json(
          rpcError(id, -32601, `Method not found: ${method}`),
          { status: 200, headers: CORS_HEADERS },
        );
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal error.";
    return NextResponse.json(rpcError(id, -32603, message), {
      status: 500,
      headers: CORS_HEADERS,
    });
  }
}

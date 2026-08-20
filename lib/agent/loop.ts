import { AGENT_TOOLS, ToolCall, executeTool } from "./tools";
import { buildAgentSystemPrompt } from "./system-prompt";

const MODEL = "zai-org/GLM-5.2";
const MAX_ITERATIONS = 30;

export interface AgentMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}

export interface AgentStreamEvent {
  type: "text" | "tool_call" | "tool_result" | "thinking" | "done" | "error";
  content?: string;
  toolCall?: ToolCall;
  toolResult?: { name: string; output: string; isError: boolean };
  error?: string;
}

async function createToolCompletion(opts: {
  model: string;
  messages: Array<{ role: string; content: string; tool_call_id?: string; tool_calls?: Array<{ id: string; type: string; index: number; function: { name: string; arguments: string } }> }>;
  tools: Array<{ type: string; function: { name: string; description: string; parameters: unknown } }>;
  temperature: number;
  max_tokens: number;
}): Promise<{ content: string | null; tool_calls?: Array<{ id: string; function: { name: string; arguments: string } }>; usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number } }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured.");

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": process.env.OPENROUTER_REFERER || "http://localhost:3000",
      "X-Title": process.env.OPENROUTER_APP_NAME || "VibecodeAI Mobile",
    },
    body: JSON.stringify({
      model: opts.model,
      messages: opts.messages,
      tools: opts.tools,
      temperature: opts.temperature,
      max_tokens: opts.max_tokens,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "Unknown error");
    throw new Error(`OpenRouter error ${res.status}: ${errText}`);
  }

  const json = await res.json();
  const choice = json.choices?.[0];
  return {
    content: choice?.message?.content ?? null,
    tool_calls: choice?.message?.tool_calls,
    usage: json.usage,
  };
}

export async function* runAgentLoop(
  userMessage: string,
  sessionId: string,
  chatHistory: AgentMessage[] = [],
  options: { model?: string; githubToken?: string } = {},
): AsyncGenerator<AgentStreamEvent> {
  const model = options.model || MODEL;

  const messages: AgentMessage[] = [
    { role: "system", content: buildAgentSystemPrompt() },
    ...chatHistory,
    { role: "user", content: userMessage },
  ];

  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
    const response = await createToolCompletion({
      model,
      messages: messages.map((m) => {
        if (m.role === "tool") {
          return {
            role: "tool" as const,
            content: m.content,
            tool_call_id: m.tool_call_id || "",
          };
        }
        if (m.role === "assistant" && m.tool_calls) {
          return {
            role: "assistant" as const,
            content: m.content,
            tool_calls: m.tool_calls.map((tc, i) => ({
              id: tc.id,
              type: "function" as const,
              index: i,
              function: {
                name: tc.name,
                arguments: JSON.stringify(tc.arguments),
              },
            })),
          };
        }
        return { role: m.role, content: m.content };
      }),
      tools: AGENT_TOOLS.map((tool) => ({
        type: "function" as const,
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.parameters,
        },
      })),
      temperature: 0.4,
      max_tokens: 4096,
    });

    if (!response.content && (!response.tool_calls || response.tool_calls.length === 0)) {
      yield { type: "error", error: "No response from model" };
      return;
    }

    // If the model wants to call tools
    if (response.tool_calls && response.tool_calls.length > 0) {
      if (response.content) {
        yield { type: "text", content: response.content };
      }

      messages.push({
        role: "assistant",
        content: response.content || "",
        tool_calls: response.tool_calls.map((tc) => ({
          id: tc.id,
          name: tc.function.name,
          arguments: JSON.parse(tc.function.arguments || "{}"),
        })),
      });

      for (const toolCall of response.tool_calls) {
        const call: ToolCall = {
          id: toolCall.id,
          name: toolCall.function.name,
          arguments: JSON.parse(toolCall.function.arguments || "{}"),
        };

        yield { type: "tool_call", toolCall: call };

        const result = await executeTool(call, sessionId, options.githubToken);

        yield { type: "tool_result", toolResult: { name: call.name, output: result.output, isError: result.isError } };

        messages.push({
          role: "tool",
          content: result.output,
          tool_call_id: result.toolCallId,
        });
      }
    } else {
      if (response.content) {
        yield { type: "text", content: response.content };
      }

      yield { type: "done" };
      return;
    }
  }

  yield { type: "error", error: "Maximum iterations reached" };
}

export function parseToolCallsFromStream(
  content: string,
): ToolCall[] {
  const toolCalls: ToolCall[] = [];
  const toolCallRegex = /<tool_call>([\s\S]*?)<\/tool_call>/g;
  let match;

  while ((match = toolCallRegex.exec(content)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      toolCalls.push({
        id: `call_${Date.now()}`,
        name: parsed.name,
        arguments: parsed.arguments || {},
      });
    } catch {
      // Skip invalid tool calls
    }
  }

  return toolCalls;
}
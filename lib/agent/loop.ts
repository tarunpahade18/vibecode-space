import Together from "together-ai";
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

export async function* runAgentLoop(
  userMessage: string,
  sessionId: string,
  chatHistory: AgentMessage[] = [],
  options: { model?: string; githubToken?: string } = {},
): AsyncGenerator<AgentStreamEvent> {
  const model = options.model || MODEL;

  const together = new Together({
    baseURL: process.env.HELICONE_API_KEY
      ? "https://together.helicone.ai/v1"
      : undefined,
    defaultHeaders: process.env.HELICONE_API_KEY
      ? {
          "Helicone-Auth": `Bearer ${process.env.HELICONE_API_KEY}`,
          "Helicone-Property-appname": "DevinClone",
          "Helicone-Session-Id": sessionId,
        }
      : undefined,
  });

  const messages: AgentMessage[] = [
    { role: "system", content: buildAgentSystemPrompt() },
    ...chatHistory,
    { role: "user", content: userMessage },
  ];

  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
    const response = await together.chat.completions.create({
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

    const choice = response.choices[0];
    if (!choice?.message) {
      yield { type: "error", error: "No response from model" };
      return;
    }

    const assistantMessage = choice.message;

    // If the model wants to call tools
    if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      // Yield text content if any
      if (assistantMessage.content) {
        yield { type: "text", content: assistantMessage.content };
      }

      // Add assistant message to history
      messages.push({
        role: "assistant",
        content: assistantMessage.content || "",
        tool_calls: assistantMessage.tool_calls.map((tc) => ({
          id: tc.id!,
          name: tc.function!.name,
          arguments: JSON.parse(tc.function!.arguments || "{}"),
        })),
      });

      // Execute each tool call
      for (const toolCall of assistantMessage.tool_calls) {
        const call: ToolCall = {
          id: toolCall.id!,
          name: toolCall.function!.name,
          arguments: JSON.parse(toolCall.function!.arguments || "{}"),
        };

        yield { type: "tool_call", toolCall: call };

        // Execute the tool
        const result = await executeTool(call, sessionId, options.githubToken);

        yield { type: "tool_result", toolResult: { name: call.name, output: result.output, isError: result.isError } };

        // Add tool result to messages
        messages.push({
          role: "tool",
          content: result.output,
          tool_call_id: result.toolCallId,
        });
      }
    } else {
      // No tool calls - the model is done
      if (assistantMessage.content) {
        yield { type: "text", content: assistantMessage.content };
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
  // This is a fallback for parsing tool calls from text if the API doesn't use function calling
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

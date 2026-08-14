"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Bot, User, Loader2, Wrench, FileCode, Terminal } from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "tool";
  content: string;
  toolCall?: { name: string; arguments: Record<string, string> };
  toolResult?: { name: string; output: string; isError: boolean };
  timestamp: Date;
}

interface ChatPanelProps {
  sessionId: string;
  onToolCall?: (tool: string, args: Record<string, string>) => void;
}

function ToolCallBadge({ name }: { name: string }) {
  const getIcon = () => {
    if (name.includes("file") || name.includes("read") || name.includes("write") || name.includes("edit")) {
      return <FileCode className="h-3 w-3" />;
    }
    if (name.includes("command") || name.includes("run")) {
      return <Terminal className="h-3 w-3" />;
    }
    return <Wrench className="h-3 w-3" />;
  };

  return (
    <span className="inline-flex items-center gap-1 rounded bg-blue-900/30 px-2 py-0.5 text-xs text-blue-300">
      {getIcon()}
      {name.replace(/_/g, " ")}
    </span>
  );
}

export default function ChatPanel({ sessionId, onToolCall }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const sendMessage = useCallback(async () => {
    if (!input.trim() || isStreaming) return;

    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsStreaming(true);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage.content,
          sessionId,
          chatHistory: messages.map((m) => ({
            role: m.role === "user" ? "user" : "assistant",
            content: m.content,
          })),
        }),
        signal: abortController.signal,
      });

      if (!response.ok) throw new Error("Failed to send message");

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const event = JSON.parse(line.slice(6));

              if (event.type === "text") {
                setMessages((prev) => {
                  const lastMsg = prev[prev.length - 1];
                  if (lastMsg?.role === "assistant") {
                    return [
                      ...prev.slice(0, -1),
                      { ...lastMsg, content: lastMsg.content + event.content },
                    ];
                  }
                  return [
                    ...prev,
                    {
                      id: `msg_${Date.now()}`,
                      role: "assistant",
                      content: event.content || "",
                      timestamp: new Date(),
                    },
                  ];
                });
              } else if (event.type === "tool_call") {
                onToolCall?.(event.toolCall.name, event.toolCall.arguments);
                setMessages((prev) => [
                  ...prev,
                  {
                    id: `msg_${Date.now()}`,
                    role: "tool",
                    content: `Running ${event.toolCall.name}...`,
                    toolCall: event.toolCall,
                    timestamp: new Date(),
                  },
                ]);
              } else if (event.type === "tool_result") {
                setMessages((prev) => {
                  const lastToolMsg = [...prev]
                    .reverse()
                    .find((m) => m.role === "tool" && m.toolCall);
                  if (lastToolMsg) {
                    return prev.map((m) =>
                      m.id === lastToolMsg.id
                        ? {
                            ...m,
                            content: "",
                            toolResult: event.toolResult,
                          }
                        : m,
                    );
                  }
                  return prev;
                });
              } else if (event.type === "done") {
                break;
              } else if (event.type === "error") {
                setMessages((prev) => [
                  ...prev,
                  {
                    id: `msg_${Date.now()}`,
                    role: "assistant",
                    content: `Error: ${event.error}`,
                    timestamp: new Date(),
                  },
                ]);
              }
            } catch {}
          }
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        setMessages((prev) => [
          ...prev,
          {
            id: `msg_${Date.now()}`,
            role: "assistant",
            content: `Error: ${error.message}`,
            timestamp: new Date(),
          },
        ]);
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }, [input, isStreaming, sessionId, messages, onToolCall]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    },
    [sendMessage],
  );

  return (
    <div className="flex h-full flex-col bg-[#1e1e2e]">
      <div className="flex items-center justify-between border-b border-gray-700 px-4 py-2">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-blue-400" />
          <span className="text-sm font-medium text-white">Agent</span>
        </div>
        {isStreaming && (
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <Loader2 className="h-3 w-3 animate-spin" />
            Thinking...
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-gray-500">
            <Bot className="mb-3 h-12 w-12 text-gray-600" />
            <p className="text-sm">Start a conversation with the agent</p>
            <p className="mt-1 text-xs text-gray-600">
              Ask it to fix bugs, add features, or explore the codebase
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <div key={msg.id} className="flex gap-3">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    msg.role === "user"
                      ? "bg-blue-600"
                      : msg.role === "tool"
                        ? "bg-yellow-600"
                        : "bg-green-600"
                  }`}
                >
                  {msg.role === "user" ? (
                    <User className="h-4 w-4 text-white" />
                  ) : msg.role === "tool" ? (
                    <Wrench className="h-4 w-4 text-white" />
                  ) : (
                    <Bot className="h-4 w-4 text-white" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  {msg.toolCall && (
                    <div className="mb-1">
                      <ToolCallBadge name={msg.toolCall.name} />
                    </div>
                  )}
                  {msg.toolResult ? (
                    <div className="rounded bg-gray-800 p-2 text-xs">
                      {msg.toolResult.isError ? (
                        <span className="text-red-400">{msg.toolResult.output}</span>
                      ) : (
                        <pre className="max-h-40 overflow-auto whitespace-pre-wrap text-gray-300">
                          {msg.toolResult.output.slice(0, 1000)}
                        </pre>
                      )}
                    </div>
                  ) : (
                    <div className="prose prose-invert prose-sm max-w-none">
                      <p className="whitespace-pre-wrap text-sm text-gray-200">
                        {msg.content}
                      </p>
                    </div>
                  )}
                  <div className="mt-1 text-xs text-gray-600">
                    {msg.timestamp.toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="border-t border-gray-700 p-3">
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask the agent to do something..."
            rows={1}
            className="flex-1 resize-none rounded-lg border border-gray-600 bg-gray-800 px-3 py-2 text-sm text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none"
            disabled={isStreaming}
          />
          <button
            onClick={sendMessage}
            disabled={isStreaming || !input.trim()}
            className="rounded-lg bg-blue-600 p-2 text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

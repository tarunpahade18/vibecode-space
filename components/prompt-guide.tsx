"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Spinner from "@/components/spinner";
import ArrowRightIcon from "@/components/icons/arrow-right";

type Question = {
  question: string;
  options: Array<{ label: string; value: string }>;
  multiSelect?: boolean;
};

type Message =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string }
  | { role: "question"; content: string; questions: Question[] };

export default function PromptGuide({
  onComplete,
  projectId,
}: {
  onComplete: (prompt: string) => void;
  projectId?: string;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [guideId, setGuideId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentQuestions, setCurrentQuestions] = useState<Question[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput("");
    setLoading(true);

    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);

    try {
      const res = await fetch("/api/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guideId,
          prompt: userMessage,
          projectId,
        }),
      });

      const data = await res.json();

      if (data.guideId) setGuideId(data.guideId);

      if (data.status === "ready") {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.summary || "Great! Let's build this." },
        ]);
        setTimeout(() => onComplete(data.prompt), 1000);
      } else if (data.status === "questioning" && data.questions) {
        setCurrentQuestions(data.questions);
        setMessages((prev) => [
          ...prev,
          {
            role: "question",
            content: data.summary || "I have a few questions:",
            questions: data.questions,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Something went wrong. Please try again." },
      ]);
    }

    setLoading(false);
  };

  const handleOptionSelect = async (questionIndex: number, answer: string) => {
    setLoading(true);

    setMessages((prev) => [...prev, { role: "user", content: answer }]);

    // Remove the answered question from display
    setCurrentQuestions((prev) => prev.filter((_, i) => i !== questionIndex));

    try {
      const res = await fetch("/api/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guideId,
          answer,
          questionIndex: questionIndex + 1,
        }),
      });

      const data = await res.json();

      if (data.status === "ready") {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.summary || "Perfect! Let's build this." },
        ]);
        setTimeout(() => onComplete(data.prompt), 1000);
      } else if (data.status === "questioning" && data.questions) {
        setCurrentQuestions(data.questions);
        setMessages((prev) => [
          ...prev,
          {
            role: "question",
            content: data.summary || "",
            questions: data.questions,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Something went wrong. Please try again." },
      ]);
    }

    setLoading(false);
  };

  return (
    <div className="flex h-full flex-col">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto max-w-2xl space-y-4">
          {messages.length === 0 && (
            <div className="py-12 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500">
                <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900">
                What do you want to build?
              </h2>
              <p className="mt-2 text-gray-500">
                Describe your app idea and I&apos;ll help you build it.
                <br />
                I&apos;ll ask questions to make sure we get it right.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {[
                  "A SaaS dashboard with auth",
                  "An e-commerce store",
                  "A portfolio site",
                  "A task management app",
                  "A real-time chat app",
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => setInput(suggestion)}
                    className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-600 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i}>
              {msg.role === "user" && (
                <div className="flex justify-end">
                  <div className="max-w-[80%] rounded-2xl bg-violet-600 px-4 py-2.5 text-sm text-white">
                    {msg.content}
                  </div>
                </div>
              )}

              {msg.role === "assistant" && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-2xl bg-gray-100 px-4 py-2.5 text-sm text-gray-700">
                    {msg.content}
                  </div>
                </div>
              )}

              {msg.role === "question" && (
                <div className="space-y-3">
                  {msg.content && (
                    <div className="flex justify-start">
                      <div className="max-w-[80%] rounded-2xl bg-gray-100 px-4 py-2.5 text-sm text-gray-700">
                        {msg.content}
                      </div>
                    </div>
                  )}
                  {msg.questions.map((q, qi) => (
                    <div key={qi} className="flex justify-start">
                      <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                        <p className="mb-3 text-sm font-medium text-gray-900">
                          {q.question}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {q.options.map((opt) => (
                            <button
                              key={opt.value}
                              onClick={() => handleOptionSelect(qi, opt.value)}
                              disabled={loading}
                              className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-medium text-gray-700 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-50"
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && messages.length > 0 && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-gray-100 px-4 py-2.5">
                <Spinner />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 bg-white px-4 py-4">
        <form onSubmit={handleSubmit} className="mx-auto max-w-2xl">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your app idea..."
              disabled={loading}
              className="flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white hover:opacity-90 disabled:opacity-50"
            >
              <Spinner loading={loading}>
                <ArrowRightIcon />
              </Spinner>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

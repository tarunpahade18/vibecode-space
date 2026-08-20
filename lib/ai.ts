const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

export function getAIProvider(): "openrouter" {
  return "openrouter";
}

/**
 * Lightweight streaming AI client using fetch.
 * Works with OpenRouter (OpenAI-compatible).
 */
export function createOpenRouterStream(opts: {
  model: string;
  messages: { role: string; content: string }[];
  temperature?: number;
  max_tokens?: number;
}): ReadableStream {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  const ctrlHolder: { current: ReadableStreamDefaultController<Uint8Array> | null } = { current: null };
  const readable = new ReadableStream<Uint8Array>({
    start(c) {
      ctrlHolder.current = c;
    },
  });

  const abortController = new AbortController();

  (async () => {
    const ctrl = ctrlHolder.current!;
    try {
      const res = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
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
          temperature: opts.temperature ?? 0.4,
          max_tokens: opts.max_tokens ?? 20000,
          stream: true,
        }),
        signal: abortController.signal,
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "Unknown error");
        ctrl.enqueue(
          new TextEncoder().encode(
            JSON.stringify({ error: `OpenRouter error ${res.status}: ${errText}` })
          )
        );
        ctrl.close();
        return;
      }

      const reader = res.body!.getReader();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        ctrl.enqueue(value);
      }
      ctrl.close();
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        console.error("Stream error:", err);
        try {
          ctrl.enqueue(
            new TextEncoder().encode(
              JSON.stringify({ error: "Stream failed" })
            )
          );
          ctrl.close();
        } catch {}
      }
    }
  })();

  return readable;
}

/**
 * Collect the full text from a stream (for saving to DB).
 */
export async function collectStreamText(
  stream: ReadableStream
): Promise<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let fullText = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    for (const line of chunk.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith("data: ")) continue;
      const data = trimmed.slice(6);
      if (data === "[DONE]") continue;
      try {
        const parsed = JSON.parse(data);
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) fullText += delta;
      } catch {}
    }
  }

  return fullText;
}

/**
 * Non-streaming completion using OpenRouter.
 */
export async function createCompletion(opts: {
  model: string;
  messages: { role: string; content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> }[];
  temperature?: number;
  max_tokens?: number;
}): Promise<{ content: string; usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number } }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  const res = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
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
      temperature: opts.temperature ?? 0.4,
      max_tokens: opts.max_tokens ?? 4000,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "Unknown error");
    throw new Error(`OpenRouter error ${res.status}: ${errText}`);
  }

  const json = await res.json();
  return {
    content: json.choices?.[0]?.message?.content ?? "",
    usage: json.usage,
  };
}

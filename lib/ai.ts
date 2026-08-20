import Together from "together-ai";

/**
 * Create an AI client. Uses OpenRouter when OPENROUTER_API_KEY is set,
 * otherwise falls back to Together AI using TOGETHER_API_KEY.
 *
 * OpenRouter is OpenAI-compatible, so the Together SDK works with a custom
 * baseURL and the required OpenRouter headers.
 */
export function createAIClient(): Together {
  const openRouterKey = process.env.OPENROUTER_API_KEY;
  const togetherKey = process.env.TOGETHER_API_KEY;

  if (openRouterKey) {
    return new Together({
      apiKey: openRouterKey,
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": process.env.OPENROUTER_REFERER || "http://localhost:3000",
        "X-Title": process.env.OPENROUTER_APP_NAME || "VibecodeAI Mobile",
      },
    });
  }

  if (!togetherKey) {
    throw new Error(
      "No AI API key configured. Set OPENROUTER_API_KEY or TOGETHER_API_KEY.",
    );
  }

  const options: ConstructorParameters<typeof Together>[0] = { apiKey: togetherKey };
  if (process.env.HELICONE_API_KEY) {
    options.baseURL = "https://together.helicone.ai/v1";
    options.defaultHeaders = {
      "Helicone-Auth": `Bearer ${process.env.HELICONE_API_KEY}`,
    };
  }
  return new Together(options);
}

export function getAIProvider(): "openrouter" | "together" {
  return process.env.OPENROUTER_API_KEY ? "openrouter" : "together";
}

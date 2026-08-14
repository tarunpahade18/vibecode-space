import Together from "together-ai";

export type QuestionOption = {
  label: string;
  value: string;
};

export type GuideQuestion = {
  question: string;
  options: QuestionOption[];
  multiSelect?: boolean;
};

export type AnalysisResult = {
  needsClarification: false;
  readyToBuild: true;
  summary?: string;
} | {
  needsClarification: true;
  questions: GuideQuestion[];
  summary: string;
};

const ANALYSIS_PROMPT = `You are vibecode.space's AI assistant. Your job is to analyze a user's app idea and determine if you have enough information to build it, or if you need to ask clarifying questions.

When analyzing, consider:
1. **Framework**: React, Next.js, Vue, Nuxt, Svelte, Astro, or React Native?
2. **Features**: What specific features does the user want?
3. **Data**: Does the app need a database, API, or external services?
4. **Auth**: Does the app need user authentication?
5. **Payments**: Does the app need payment processing?
6. **Design**: Any specific design preferences or UI requirements?

RULES:
- If the prompt is clear and specific enough (e.g., "Build a todo app with React"), return readyToBuild: true
- If the prompt is vague or missing key info, return needsClarification: true with 1-3 focused questions
- Each question should have 2-4 options with clear labels
- Questions should be specific to what's actually missing, not generic
- Never ask about things already mentioned in the prompt

Response format (JSON only, no markdown):
{
  "needsClarification": true/false,
  "summary": "Brief summary of what needs clarification or what will be built",
  "questions": [
    {
      "question": "What framework would you like to use?",
      "options": [
        { "label": "React", "value": "react" },
        { "label": "Next.js", "value": "nextjs" }
      ],
      "multiSelect": false
    }
  ]
}`;

export async function analyzePrompt(
  prompt: string,
  existingContext?: string,
): Promise<AnalysisResult> {
  const together = new Together();

  const contextBlock = existingContext
    ? `\n\nExisting context from previous answers:\n${existingContext}`
    : "";

  const response = await together.chat.completions.create({
    model: "zai-org/GLM-5.2",
    messages: [
      { role: "system", content: ANALYSIS_PROMPT },
      {
        role: "user",
        content: `Analyze this app idea and tell me if you need more info:\n\n"${prompt}"${contextBlock}`,
      },
    ],
    temperature: 0.3,
    max_tokens: 1000,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content || "{}";

  try {
    const parsed = JSON.parse(content);
    if (parsed.needsClarification && parsed.questions?.length > 0) {
      return {
        needsClarification: true,
        questions: parsed.questions,
        summary: parsed.summary || "",
      };
    }
    return { needsClarification: false, readyToBuild: true };
  } catch {
    // If JSON parsing fails, assume ready to build
    return { needsClarification: false, readyToBuild: true };
  }
}

export function buildContextFromAnswers(
  answers: Array<{ question: string; answer: string }>,
): string {
  return answers
    .map((a) => `${a.question}: ${a.answer}`)
    .join("\n");
}

export function buildPromptWithContext(
  originalPrompt: string,
  context: string,
): string {
  if (!context) return originalPrompt;
  return `${originalPrompt}\n\nUser preferences:\n${context}`;
}

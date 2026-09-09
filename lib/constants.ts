// Model aliases for Together AI
export const MODEL_ALIASES: Record<string, string> = {
  // Legacy OpenRouter IDs → Together AI
  "anthropic/claude-3.5-sonnet": "nvidia/nemotron-3-ultra-550b-a55b",
  "anthropic/claude-3.7-sonnet": "nvidia/nemotron-3-ultra-550b-a55b",
  "openai/gpt-4o": "nvidia/nemotron-3-ultra-550b-a55b",
  "openai/gpt-4o-mini": "nvidia/nemotron-3-ultra-550b-a55b",
  "google/gemini-2.5-flash-preview": "nvidia/nemotron-3-ultra-550b-a55b",
  "deepseek/deepseek-chat": "nvidia/nemotron-3-ultra-550b-a55b",
  "meta-llama/llama-3.3-70b-instruct": "nvidia/nemotron-3-ultra-550b-a55b",
  "qwen/qwen-2.5-coder-32b-instruct": "nvidia/nemotron-3-ultra-550b-a55b",
  "nvidia/nemotron-3.5-lightning:free": "nvidia/nemotron-3-ultra-550b-a55b",
  // Legacy Together IDs
  "zai-org/GLM-4.6": "nvidia/nemotron-3-ultra-550b-a55b",
  "zai-org/GLM-5": "nvidia/nemotron-3-ultra-550b-a55b",
  "zai-org/GLM-5.1": "nvidia/nemotron-3-ultra-550b-a55b",
  "zai-org/GLM-5.2": "nvidia/nemotron-3-ultra-550b-a55b",
  "Qwen/Qwen2.5-Coder-32B-Instruct": "nvidia/nemotron-3-ultra-550b-a55b",
  "MiniMaxAI/MiniMax-M2.5": "nvidia/nemotron-3-ultra-550b-a55b",
  "MiniMaxAI/MiniMax-M2.7": "nvidia/nemotron-3-ultra-550b-a55b",
  "MiniMaxAI/MiniMax-M3": "nvidia/nemotron-3-ultra-550b-a55b",
  "moonshotai/Kimi-K2.5": "nvidia/nemotron-3-ultra-550b-a55b",
  "moonshotai/Kimi-K2-Instruct-0905": "nvidia/nemotron-3-ultra-550b-a55b",
  "moonshotai/Kimi-K2.6": "nvidia/nemotron-3-ultra-550b-a55b",
  "moonshotai/Kimi-K2.7-Code": "nvidia/nemotron-3-ultra-550b-a55b",
  "deepseek-ai/DeepSeek-V3.1": "nvidia/nemotron-3-ultra-550b-a55b",
  "deepseek-ai/DeepSeek-V3": "nvidia/nemotron-3-ultra-550b-a55b",
  "Qwen/Qwen3-Coder-Next-FP8": "nvidia/nemotron-3-ultra-550b-a55b",
  "Qwen/Qwen3-Coder-480B-A35B-Instruct-FP8": "nvidia/nemotron-3-ultra-550b-a55b",
  "Qwen/Qwen3-235B-A22B-Instruct-2507-FP8": "nvidia/nemotron-3-ultra-550b-a55b",
  "Qwen/Qwen3-235B-A22B-Instruct-2507-tput": "nvidia/nemotron-3-ultra-550b-a55b",
  "Qwen/Qwen3.7-Max": "nvidia/nemotron-3-ultra-550b-a55b",
  "nvidia/nemotron-3-ultra-550b-a55b": "nvidia/nemotron-3-ultra-550b-a55b",
  "nvidia/nemotron-3-ultra-550b-a55b:free": "nvidia/nemotron-3-ultra-550b-a55b",
  "meta-llama/Llama-3.3-70B-Instruct-Turbo": "nvidia/nemotron-3-ultra-550b-a55b",
};

export function resolveModel(model: string): string {
  return MODEL_ALIASES[model] ?? model;
}

export const PLANNING_MODEL = "nvidia/nemotron-3-ultra-550b-a55b";

export type ModelOption = {
  label: string;
  value: string;
  hidden?: boolean;
  note?: string;
};

export const MODELS: ModelOption[] = [
  {
    label: "Nemotron 3 Ultra (Free)",
    value: "nvidia/nemotron-3-ultra-550b-a55b",
  },
];

export const SUGGESTED_PROMPTS = [
  {
    title: "Sneaker Drop",
    description:
      "Build a one-page landing page for a limited sneaker drop: a bold hero with the drop name and release tagline, a short 'the drop' block listing the colorways with their release times, and a release-date call-to-action. Aesthetic: loud, athletic, and confident, with a light background, one saturated accent, chunky bold display type, and tight, punchy spacing.",
  },
  {
    title: "Expense Tracker",
    description:
      "Make a personal expense tracker where I can log expenses with categories like food, transport, and entertainment. Show a monthly breakdown with interactive pie and bar charts plus a running total. Aesthetic: a calm, cool financial-ledger feel, with a serif display heading over a tight, gridded data layout.",
  },
  {
    title: "Sourdough",
    description:
      "Build a one-page site for a sourdough bakery: a hero introducing the bakery and its signature loaf, a fermentation timeline shown as a day-by-day horizontal sequence, and a 'today's bake' schedule. Aesthetic: warm, editorial, and hand-made, like a small bakery's own printed booklet.",
  },
  {
    title: "Team Chat",
    description:
      "Build a one-page team chat app: a sidebar listing a few channels and direct messages, a main pane showing the selected channel's message thread, and a composer to send a message. Seed a few channels and messages, and append new messages locally. Aesthetic: a clean SaaS app shell, with a sidebar plus a content area, a calm neutral base, and one accent for the active channel and the send button.",
  },
  {
    title: "Beat Maker",
    description:
      "Build a one-page beat maker: a step-sequencer grid of a few drum sounds across 8 or 16 steps, a play/stop button, and a tempo slider. Tapping a cell arms it, and play loops through the steps, triggering each sound with the Web Audio API (synthesize the sounds, no external samples). Aesthetic: a bold, playful grid, with bright accent pads on a dark surface and chunky controls.",
  },
  {
    title: "Palette",
    description:
      "Build a one-page color palette generator: a row of five swatches, a button to generate a new harmonious palette, and the ability to lock individual swatches so they survive regeneration. Show each color's hex value and copy it on click. Aesthetic: a clean design-tool feel, with big full-bleed swatches, minimal chrome, and the palette as the page.",
  },
  {
    title: "Next.js Blog",
    description:
      "Build a Next.js blog with a homepage listing posts, individual post pages with markdown content, and a sidebar with categories. Use App Router, server components for data fetching, and Tailwind for styling. Aesthetic: clean, readable typography with a focus on content hierarchy.",
    framework: "nextjs" as const,
  },
  {
    title: "Astro Portfolio",
    description:
      "Build a personal portfolio site with Astro: a hero section, project showcase grid, about section, and contact form. Use Astro components for static content and a React island for the interactive contact form. Aesthetic: minimal, elegant, with strong typography and subtle animations.",
    framework: "astro" as const,
  },
  {
    title: "React Native Task App",
    description:
      "Build a React Native task management app with a list of tasks, ability to add/complete/delete tasks, and category filtering. Use Expo, React Navigation for tabs, and a clean card-based UI. Aesthetic: soft, friendly colors with smooth animations and clear visual feedback.",
    framework: "react-native" as const,
  },
];

import { z } from "zod";
import {
  CARD_COUNTS,
  MAX_NOTES_CHARS,
  MIN_NOTES_CHARS,
  type GenerationMode,
  type GenerationResult,
} from "./ai-shared";

export { CARD_COUNTS, MAX_NOTES_CHARS, MIN_NOTES_CHARS };
export type { CardCount, GeneratedCard, GenerationMode, GenerationResult } from "./ai-shared";

export class AiError extends Error {}

type AiConfig = {
  provider: "openai" | "anthropic";
  apiKey: string;
  model: string;
  baseURL: string;
  label: string;
};

function providerLabel(baseURL: string, model: string): string {
  if (baseURL.includes("openrouter.ai")) return `OpenRouter · ${model}`;
  if (baseURL.includes("api.openai.com")) return `OpenAI · ${model}`;
  return `Local · ${model}`;
}

export function aiConfig(): AiConfig | null {
  const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
  if (apiKey) {
    // Any OpenAI-compatible endpoint: OpenAI, OpenRouter, Ollama, LM Studio, etc.
    const openRouter = apiKey.startsWith("sk-or-") || process.env.AI_BASE_URL?.includes("openrouter.ai");
    const baseURL = (
      process.env.AI_BASE_URL ||
      (openRouter ? "https://openrouter.ai/api/v1" : "https://api.openai.com/v1")
    ).replace(/\/$/, "");
    const model = process.env.AI_MODEL || (openRouter ? "openai/gpt-4.1-mini" : "gpt-4.1-mini");
    return {
      provider: "openai",
      apiKey,
      model,
      baseURL,
      label: providerLabel(baseURL, model),
    };
  }

  if (process.env.ANTHROPIC_API_KEY) {
    const model = process.env.AI_MODEL || "claude-sonnet-4-20250514";
    return {
      provider: "anthropic",
      apiKey: process.env.ANTHROPIC_API_KEY,
      model,
      baseURL: "https://api.anthropic.com",
      label: `Anthropic · ${model}`,
    };
  }

  return null;
}

export function isAiConfigured(): boolean {
  return aiConfig() !== null;
}

export function aiProviderLabel(): string | null {
  return aiConfig()?.label ?? null;
}

const OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["deckName", "cards"],
  properties: {
    deckName: { type: "string" },
    cards: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["front", "back"],
        properties: {
          front: { type: "string" },
          back: { type: "string" },
        },
      },
    },
  },
} as const;

const RawSchema = z.object({
  deckName: z.string().optional(),
  cards: z.array(z.object({ front: z.string(), back: z.string() })),
});

export function buildPrompt(input: {
  mode: GenerationMode;
  text: string;
  count: number;
}): { system: string; user: string } {
  const system = [
    "You are StudyStreak's study assistant. Turn the student's material into high-quality flashcards.",
    "Rules:",
    `- Produce at most ${input.count} cards, prioritizing the most important material.`,
    "- One fact per card. Front = a short question or term; back = a concise, complete answer (under ~30 words).",
    "- Split vocabulary lists and definitions into one card per term.",
    "- Prefer understanding over trivia. Avoid yes/no questions.",
    "- Do not duplicate cards or test the same fact twice.",
    "- Use the same language as the source material.",
    "- Never invent facts that are not supported by the material.",
    "- Suggest a short deck title (max 6 words).",
    'Respond with JSON only: {"deckName": string, "cards": [{"front": string, "back": string}]}',
  ].join("\n");

  const user =
    input.mode === "notes"
      ? `Create flashcards from these notes. Extract definitions, key terms, dates, formulas, and anything worth remembering:\n\n${input.text}`
      : `Create flashcards that teach this topic to a motivated student. Cover the core concepts someone should know after studying it:\n\n${input.text}`;

  return { system, user };
}

function extractJson(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fall through to brace extraction.
  }

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      // Fall through to error.
    }
  }

  throw new AiError("The AI response wasn't valid JSON. Try again.");
}

function httpError(status: number): AiError {
  if (status === 401 || status === 403) {
    return new AiError(
      "The AI API key was rejected. Check AI_API_KEY (or OPENAI_API_KEY / ANTHROPIC_API_KEY) in .env.local.",
    );
  }
  if (status === 429) {
    return new AiError("The AI provider is rate-limiting requests. Wait a moment and try again.");
  }
  if (status === 402) {
    return new AiError(
      "This OpenRouter account has no purchased credits for that model. Set AI_MODEL=openrouter/free (or add credits at openrouter.ai/settings/credits), or use a local model.",
    );
  }
  return new AiError(`The AI provider returned an error (HTTP ${status}). Try again.`);
}

async function callOpenAI(config: AiConfig, system: string, user: string): Promise<unknown> {
  async function request(withSchema: boolean) {
    return fetch(`${config.baseURL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.4,
        max_tokens: 3000,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        ...(withSchema
          ? {
              response_format: {
                type: "json_schema",
                json_schema: { name: "flashcards", strict: true, schema: OUTPUT_SCHEMA },
              },
            }
          : {}),
      }),
      signal: AbortSignal.timeout(60_000),
    });
  }

  let response = await request(true);
  if (response.status === 400 || response.status === 422) {
    // Some OpenAI-compatible servers (Ollama, LM Studio) don't support json_schema.
    response = await request(false);
  }

  if (!response.ok) throw httpError(response.status);

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new AiError("The AI provider returned an empty response. Try again.");
  return extractJson(content);
}

async function callAnthropic(config: AiConfig, system: string, user: string): Promise<unknown> {
  const response = await fetch(`${config.baseURL}/v1/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 3000,
      temperature: 0.4,
      system,
      messages: [{ role: "user", content: user }],
      tools: [
        {
          name: "make_flashcards",
          description: "Return the generated flashcards and a short deck title.",
          input_schema: OUTPUT_SCHEMA,
        },
      ],
      tool_choice: { type: "tool", name: "make_flashcards" },
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) throw httpError(response.status);

  const data = (await response.json()) as {
    content?: { type: string; input?: unknown }[];
  };
  const toolUse = data.content?.find((block) => block.type === "tool_use");
  if (!toolUse?.input) throw new AiError("The AI provider returned an empty response. Try again.");
  return toolUse.input;
}

/** Validate and clean model output before it touches the database. */
export function normalizeGeneration(input: unknown, count: number): GenerationResult {
  const parsed = RawSchema.safeParse(input);
  if (!parsed.success) {
    throw new AiError("The AI returned an unexpected format. Try again.");
  }

  const seen = new Set<string>();
  const cards = parsed.data.cards
    .map((card) => ({
      front: card.front.trim().slice(0, 500),
      back: card.back.trim().slice(0, 1000),
    }))
    .filter((card) => card.front.length > 0 && card.back.length > 0)
    .filter((card) => {
      const key = card.front.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, count);

  if (cards.length === 0) {
    throw new AiError("The AI didn't return any usable cards. Add more detail and try again.");
  }

  const deckName = (parsed.data.deckName ?? "").trim().slice(0, 80) || "Generated deck";

  return { deckName, cards };
}

export async function generateFlashcards(input: {
  mode: GenerationMode;
  text: string;
  count: number;
}): Promise<GenerationResult> {
  const config = aiConfig();
  if (!config) {
    throw new AiError(
      "AI generation isn't configured. Add AI_API_KEY (and AI_BASE_URL/AI_MODEL for OpenRouter or local models) to .env.local.",
    );
  }

  const text = input.text?.trim() ?? "";
  if (text.length < MIN_NOTES_CHARS) {
    throw new AiError("Add a little more material — at least a couple of sentences.");
  }
  if (text.length > MAX_NOTES_CHARS) {
    throw new AiError("That's a lot of notes. Keep it under 20,000 characters and split it up.");
  }

  const count = (CARD_COUNTS as readonly number[]).includes(input.count) ? input.count : 10;
  const { system, user } = buildPrompt({ mode: input.mode, text, count });

  const raw =
    config.provider === "openai"
      ? await callOpenAI(config, system, user)
      : await callAnthropic(config, system, user);

  return normalizeGeneration(raw, count);
}

import { z } from "zod";
import {
  CARD_COUNTS,
  MAX_NOTES_CHARS,
  MIN_NOTES_CHARS,
  type GenerationMode,
  type GenerationResult,
} from "./ai-shared";
import { extractJson, JsonExtractionError, looksTruncated } from "./json-repair";

export { CARD_COUNTS, MAX_NOTES_CHARS, MIN_NOTES_CHARS };
export type { CardCount, GeneratedCard, GenerationMode, GenerationResult } from "./ai-shared";

export class AiError extends Error {}

/**
 * Errors worth retrying once: empty content, truncated output, unparseable
 * JSON. Shared by every provider.
 */
class AiTransientError extends AiError {}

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
    "You are PrepSmarter's study assistant. Turn the student's material into high-quality flashcards.",
    "Rules:",
    `- Produce at most ${input.count} cards, prioritizing the most important material.`,
    "- One fact per card. Front = a short question or term; back = a concise, complete answer (under ~30 words).",
    "- Split vocabulary lists and definitions into one card per term.",
    "- Prefer understanding over trivia. Avoid yes/no questions.",
    "- Do not duplicate cards or test the same fact twice.",
    "- Use the same language as the source material.",
    "- Never invent facts that are not supported by the material.",
    "- Work quickly: keep internal reasoning brief, then answer.",
    "- Suggest a short deck title (max 6 words).",
    'Respond with JSON only: {"deckName": string, "cards": [{"front": string, "back": string}]}',
  ].join("\n");

  const user =
    input.mode === "notes"
      ? `Create flashcards from these notes. Extract definitions, key terms, dates, formulas, and anything worth remembering:\n\n${input.text}`
      : `Create flashcards that teach this topic to a motivated student. Cover the core concepts someone should know after studying it:\n\n${input.text}`;

  return { system, user };
}

const REQUEST_TIMEOUT_MS = 75_000;
const FIRST_ATTEMPT_TOKENS = 4096;
const RETRY_TOKENS = 8192;

function parseContent(content: string, finishReason: string | undefined): unknown {
  try {
    return extractJson(content);
  } catch (error) {
    if (!(error instanceof JsonExtractionError)) throw error;

    if (looksTruncated(content) || finishReason === "length") {
      throw new AiTransientError("The AI response was cut off before it finished.");
    }
    throw new AiTransientError("The AI response wasn't valid JSON.");
  }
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

async function callOpenAI(
  config: AiConfig,
  system: string,
  user: string,
  maxTokens: number,
): Promise<unknown> {
  async function request(withSchema: boolean, tokens: number) {
    return fetch(`${config.baseURL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.4,
        max_tokens: tokens,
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
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  }

  let response = await request(true, maxTokens);
  if (response.status === 400 || response.status === 422) {
    // Some OpenAI-compatible servers (Ollama, LM Studio) don't support json_schema.
    response = await request(false, maxTokens);
  }
  if (response.status === 400 && maxTokens > 2048) {
    // The model's output limit can be lower than our retry budget.
    response = await request(false, 2048);
  }

  if (!response.ok) throw httpError(response.status);

  const data = (await response.json()) as {
    choices?: { message?: { content?: string | null }; finish_reason?: string }[];
  };
  const choice = data.choices?.[0];
  const content = choice?.message?.content;

  if (typeof content !== "string" || content.trim().length === 0) {
    throw new AiTransientError(
      choice?.finish_reason === "length"
        ? "The AI ran out of room before writing an answer."
        : "The AI provider returned an empty response.",
    );
  }

  return parseContent(content, choice?.finish_reason);
}

async function callAnthropic(
  config: AiConfig,
  system: string,
  user: string,
  maxTokens: number,
): Promise<unknown> {
  const response = await fetch(`${config.baseURL}/v1/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: maxTokens,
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
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) throw httpError(response.status);

  const data = (await response.json()) as {
    content?: { type: string; input?: unknown }[];
    stop_reason?: string;
  };
  const toolUse = data.content?.find((block) => block.type === "tool_use");
  if (!toolUse?.input) {
    throw new AiTransientError(
      data.stop_reason === "max_tokens"
        ? "The AI ran out of room before writing an answer."
        : "The AI provider returned an empty response.",
    );
  }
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

  const retrySystem = [
    system,
    "Your previous reply was cut off. This time, reply with compact JSON only and keep every answer under 20 words.",
  ].join("\n");

  let lastError: AiTransientError | null = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    const tokens = attempt === 1 ? FIRST_ATTEMPT_TOKENS : RETRY_TOKENS;
    try {
      const raw =
        config.provider === "openai"
          ? await callOpenAI(config, attempt === 1 ? system : retrySystem, user, tokens)
          : await callAnthropic(config, attempt === 1 ? system : retrySystem, user, tokens);
      return normalizeGeneration(raw, count);
    } catch (error) {
      if (!(error instanceof AiTransientError)) throw error;
      lastError = error;
    }
  }

  throw new AiError(
    `${lastError?.message ?? "The AI response was incomplete."} Try again, or ask for fewer cards.`,
  );
}

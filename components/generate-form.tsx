"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  FileText,
  Lightbulb,
  Loader2,
  Save,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { generateCardsAction, saveGeneratedDeck } from "@/app/actions";
import {
  CARD_COUNTS,
  MAX_NOTES_CHARS,
  MIN_NOTES_CHARS,
  type GeneratedCard,
  type GenerationMode,
} from "@/lib/ai-shared";
import { buttonStyles } from "@/lib/ui";

type DeckOption = { id: string; name: string };
type CourseOption = { id: string; name: string };

export function GenerateForm({
  decks,
  courses,
  configured,
  provider,
  defaultDeckId = "",
}: {
  decks: DeckOption[];
  courses: CourseOption[];
  configured: boolean;
  provider: string | null;
  defaultDeckId?: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<GenerationMode>("notes");
  const [text, setText] = useState("");
  const [count, setCount] = useState<number>(10);
  const [target, setTarget] = useState<string>(
    defaultDeckId && decks.some((deck) => deck.id === defaultDeckId) ? defaultDeckId : "new",
  );
  const [courseId, setCourseId] = useState("");
  const [deckName, setDeckName] = useState("");
  const [cards, setCards] = useState<GeneratedCard[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [generating, startGenerating] = useTransition();
  const [saving, startSaving] = useTransition();

  const validCards = cards.filter((card) => card.front.trim() && card.back.trim());
  const tooShort = text.trim().length < MIN_NOTES_CHARS;
  const tooLong = text.length > MAX_NOTES_CHARS;

  function generate() {
    if (!configured || tooShort || tooLong) return;
    setError(null);

    startGenerating(async () => {
      const result = await generateCardsAction({ mode, text, count });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCards(result.result.cards);
      if (target === "new") setDeckName(result.result.deckName);
      window.setTimeout(() => {
        document.getElementById("generated-preview")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 60);
    });
  }

  function save() {
    if (validCards.length === 0) return;
    setError(null);

    startSaving(async () => {
      const result = await saveGeneratedDeck({
        deckId: target === "new" ? null : target,
        courseId: target === "new" ? courseId || null : null,
        name: deckName,
        cards: validCards,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.push(`/flashcards/${result.deckId}`);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {!configured && (
        <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-white p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <Lightbulb className="size-4 text-amber-500" />
            Connect an AI provider to enable generation
          </p>
          <p className="mt-1 text-xs leading-relaxed text-amber-800/80">
            Add one of these to <code className="rounded bg-amber-100 px-1">.env.local</code> and
            restart the dev server. Works with OpenRouter, OpenAI, Anthropic, or any
            OpenAI-compatible local server such as Ollama or LM Studio.
          </p>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-amber-950/90 px-3 py-2 text-[11px] leading-relaxed text-amber-50">
{`# OpenRouter
AI_API_KEY=sk-or-v1-...
AI_BASE_URL=https://openrouter.ai/api/v1
AI_MODEL=openrouter/free

# or OpenAI
OPENAI_API_KEY=sk-...

# or Anthropic
ANTHROPIC_API_KEY=sk-ant-...`}
          </pre>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="min-w-0 rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-2">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setMode("notes")}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                mode === "notes"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              <FileText className="size-4" />
              From my notes
            </button>
            <button
              type="button"
              onClick={() => setMode("topic")}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                mode === "topic"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              <Wand2 className="size-4" />
              From a topic
            </button>
          </div>

          <label className="mt-4 flex flex-col gap-1.5">
            <span className="text-xs font-medium text-stone-600">
              {mode === "notes" ? "Paste notes or a vocabulary list" : "Describe what you want to learn"}
            </span>
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={12}
              placeholder={
                mode === "notes"
                  ? "Paste lecture notes, a textbook section, or vocab…\n\nExample:\nPhotosynthesis — process plants use to convert light energy into chemical energy. Occurs in chloroplasts. Light reactions happen in the thylakoid membrane; the Calvin cycle happens in the stroma."
                  : "Example: I have a Spanish 2 midterm on the preterite vs imperfect tense. I want to learn when to use each, the regular endings, and the common irregular verbs, with example sentences."
              }
              className="w-full resize-y rounded-xl border border-stone-300 bg-white px-3.5 py-3 text-sm leading-relaxed outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </label>
          <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-stone-400">
            <span>
              {mode === "notes"
                ? "Messy notes are fine — the AI will sort out what matters."
                : "Be specific about the level and what you want covered."}
            </span>
            <span className={`tabular-nums ${tooLong ? "text-rose-600" : ""}`}>
              {text.length.toLocaleString()} / {MAX_NOTES_CHARS.toLocaleString()}
            </span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <span className="text-xs font-medium text-stone-600">Number of cards</span>
              <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-xl bg-stone-100 p-1">
                {CARD_COUNTS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setCount(value)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                      count === value
                        ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm"
                        : "text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-stone-600">Save cards to</span>
                <select
                  value={target}
                  onChange={(event) => setTarget(event.target.value)}
                  className="h-9 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-2.5 text-sm text-stone-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="new">A new deck</option>
                  {decks.map((deck) => (
                    <option key={deck.id} value={deck.id}>
                      Add to: {deck.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {target === "new" ? (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <input
                value={deckName}
                onChange={(event) => setDeckName(event.target.value)}
                maxLength={120}
                placeholder="Deck name (AI will suggest one)"
                className="h-9 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm outline-none placeholder:text-stone-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <select
                value={courseId}
                onChange={(event) => setCourseId(event.target.value)}
                className="h-9 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-2.5 text-sm text-stone-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">No course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p className="mt-3 text-xs text-stone-500">
              New cards will be added to the end of that deck.
            </p>
          )}

          {error && (
            <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-stone-400">
              {configured
                ? `Notes are sent to ${provider} to generate cards.`
                : "Configure a provider above to enable the button."}
            </p>
            <button
              type="button"
              onClick={generate}
              disabled={!configured || generating || tooShort || tooLong}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-4 text-sm font-medium text-white shadow-lg shadow-indigo-600/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-600/25 disabled:cursor-not-allowed disabled:from-stone-300 disabled:via-stone-300 disabled:to-stone-300 disabled:shadow-none"
            >
              {generating ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {generating ? "Generating…" : `Generate ${count} cards`}
            </button>
          </div>
        </section>

        <aside className="flex h-fit min-w-0 flex-col gap-4">
          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-fuchsia-50 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-indigo-900">
              <Sparkles className="size-4 text-indigo-500" />
              What makes good cards
            </p>
            <ul className="mt-2 space-y-2 text-xs leading-relaxed text-indigo-900/80">
              <li>• Paste the whole page — messy formatting is fine.</li>
              <li>• One deck per lecture or chapter keeps review focused.</li>
              <li>• Pick 10–15 cards for a quick session; 20+ for exam prep.</li>
              <li>• Review the preview and delete anything obvious before saving.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-sm font-semibold">Prefer to type them?</p>
            <p className="mt-1 text-xs text-stone-500">
              You can always add cards by hand, one at a time.
            </p>
            <Link
              href="/flashcards"
              className={buttonStyles({ variant: "secondary", size: "sm", className: "mt-3" })}
            >
              Back to decks
            </Link>
          </div>
        </aside>
      </div>

      {cards.length > 0 && (
        <section
          id="generated-preview"
          className="scroll-mt-24 rounded-2xl border border-stone-200 bg-white p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">
                Preview · {cards.length} card{cards.length === 1 ? "" : "s"}
              </h2>
              <p className="mt-0.5 text-xs text-stone-500">
                Edit or remove anything before saving. AI can make mistakes.
              </p>
            </div>
            <span className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
              {target === "new" ? deckName || "New deck" : "Adding to existing deck"}
            </span>
          </div>

          <ol className="mt-4 flex flex-col gap-2">
            {cards.map((card, index) => (
              <li
                key={index}
                className="flex items-start gap-2 rounded-xl border border-stone-200 bg-stone-50/50 p-2.5"
              >
                <span className="mt-2 grid size-6 shrink-0 place-items-center rounded-full bg-white text-xs font-semibold text-stone-500 ring-1 ring-stone-200">
                  {index + 1}
                </span>
                <textarea
                  value={card.front}
                  onChange={(event) =>
                    setCards((prev) =>
                      prev.map((item, i) =>
                        i === index ? { ...item, front: event.target.value } : item,
                      ),
                    )
                  }
                  rows={2}
                  aria-label={`Card ${index + 1} front`}
                  className="min-w-0 flex-1 resize-none rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-sm font-medium outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
                <textarea
                  value={card.back}
                  onChange={(event) =>
                    setCards((prev) =>
                      prev.map((item, i) =>
                        i === index ? { ...item, back: event.target.value } : item,
                      ),
                    )
                  }
                  rows={2}
                  aria-label={`Card ${index + 1} back`}
                  className="min-w-0 flex-1 resize-none rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-sm text-stone-600 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  onClick={() => setCards((prev) => prev.filter((_, i) => i !== index))}
                  aria-label={`Remove card ${index + 1}`}
                  className="mt-1 rounded-md p-1.5 text-stone-300 transition-colors hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ol>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-stone-500">
              {validCards.length} of {cards.length} cards ready to save
            </p>
            <button
              type="button"
              onClick={save}
              disabled={saving || validCards.length === 0}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 text-sm font-medium text-white shadow-lg shadow-emerald-600/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-600/25 disabled:cursor-not-allowed disabled:from-stone-300 disabled:to-stone-300 disabled:shadow-none"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {saving ? "Saving…" : `Save ${validCards.length} card${validCards.length === 1 ? "" : "s"}`}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

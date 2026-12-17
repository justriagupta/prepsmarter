import Link from "next/link";
import {
  ArrowRight,
  Check,
  Layers,
  ListChecks,
  PenLine,
  Shuffle,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { DailyChallengeOverview } from "@/lib/daily-challenge";

const FORMATS = [
  { label: "Multiple choice", icon: ListChecks },
  { label: "Fill in the blank", icon: PenLine },
  { label: "Flashcards", icon: Layers },
  { label: "Matching", icon: Shuffle },
];

export function DailyChallengeCard({ overview }: { overview: DailyChallengeOverview }) {
  const { available, cardCount, readyCount, completed, correct, total } = overview;

  const copy = completed
    ? `Done for today — ${correct}/${total} correct. A fresh mix is waiting tomorrow.`
    : available
      ? "One quick session across all your subjects: multiple choice, fill in the blank, matching, and flashcards."
      : "Add a few cards to a deck and your daily mixed review will appear here.";

  return (
    <section
      aria-labelledby="daily-challenge-title"
      className="relative overflow-hidden rounded-2xl border border-stone-200/90 bg-gradient-to-br from-white via-white to-amber-50/60 p-5 text-stone-900 shadow-sm sm:p-6"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-amber-300 to-emerald-300" />
      <div className="pointer-events-none absolute -right-12 -top-16 size-48 rounded-full bg-violet-100/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-16 size-52 rounded-full bg-amber-100/70 blur-3xl" />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-violet-600">
            <Sparkles className="size-3.5" />
            Daily Challenge
          </p>
          <h2
            id="daily-challenge-title"
            className="mt-1 flex flex-wrap items-center gap-2 text-xl font-semibold tracking-tight text-stone-900"
          >
            {completed ? "Today's challenge is complete" : "Today's mixed review"}
            {completed && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                <Trophy className="size-3.5 text-amber-500" />
                {correct}/{total}
              </span>
            )}
          </h2>
          <p className="mt-1.5 max-w-xl text-sm text-stone-600">{copy}</p>

          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium">
            {FORMATS.map(({ label, icon: Icon }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-stone-600"
              >
                <Icon className="size-3 text-violet-500" />
                {label}
              </span>
            ))}
            {!completed && available && (
              <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-stone-600">
                {readyCount > 0
                  ? `${readyCount} card${readyCount === 1 ? "" : "s"} ready for review`
                  : `${cardCount} card${cardCount === 1 ? "" : "s"} in the mix`}
              </span>
            )}
          </div>
        </div>

        <Link
          href={available ? "/challenge" : "/flashcards"}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-sm font-semibold text-white shadow-sm shadow-violet-600/20 transition-all hover:-translate-y-0.5 hover:from-indigo-500 hover:to-violet-500 hover:shadow-md active:translate-y-0"
        >
          {completed ? (
            <>
              <Check className="size-4" />
              See today&apos;s result
            </>
          ) : available ? (
            <>
              Start challenge
              <ArrowRight className="size-4" />
            </>
          ) : (
            <>
              Add cards
              <ArrowRight className="size-4" />
            </>
          )}
        </Link>
      </div>
    </section>
  );
}

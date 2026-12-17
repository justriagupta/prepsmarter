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
      className="relative overflow-hidden rounded-2xl border border-violet-300/40 bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-5 text-white shadow-lg shadow-indigo-600/20 sm:p-6"
    >
      <div className="pointer-events-none absolute -right-12 -top-16 size-48 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-24 left-16 size-52 rounded-full bg-fuchsia-300/20 blur-3xl" />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-100">
            <Sparkles className="size-3.5" />
            Daily Challenge
          </p>
          <h2
            id="daily-challenge-title"
            className="mt-1 flex flex-wrap items-center gap-2 text-xl font-semibold tracking-tight"
          >
            {completed ? "Today's challenge is complete" : "Today's mixed review"}
            {completed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold backdrop-blur">
                <Trophy className="size-3.5 text-amber-300" />
                {correct}/{total}
              </span>
            )}
          </h2>
          <p className="mt-1.5 max-w-xl text-sm text-indigo-100">{copy}</p>

          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium">
            {FORMATS.map(({ label, icon: Icon }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-indigo-50 backdrop-blur"
              >
                <Icon className="size-3" />
                {label}
              </span>
            ))}
            {!completed && available && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-indigo-50 backdrop-blur">
                {readyCount > 0
                  ? `${readyCount} card${readyCount === 1 ? "" : "s"} ready for review`
                  : `${cardCount} card${cardCount === 1 ? "" : "s"} in the mix`}
              </span>
            )}
          </div>
        </div>

        <Link
          href={available ? "/challenge" : "/flashcards"}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-sm font-semibold text-indigo-700 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-indigo-50 hover:shadow-md active:translate-y-0"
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

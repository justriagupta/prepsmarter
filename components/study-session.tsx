"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { CSSProperties } from "react";
import { Flame, RotateCcw, X } from "lucide-react";
import { recordReview } from "@/app/actions";
import { celebrate } from "@/lib/confetti";
import type { ReviewRating } from "@/lib/db/schema";
import type { QuizCard } from "@/lib/quiz";
import { playComplete, playRate } from "@/lib/sound";
import { buttonStyles } from "@/lib/ui";

const RATINGS: {
  key: ReviewRating;
  label: string;
  hint: string;
  className: string;
  countClass: string;
}[] = [
  {
    key: "again",
    label: "Again",
    hint: "1",
    className: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
    countClass: "text-rose-600",
  },
  {
    key: "hard",
    label: "Hard",
    hint: "2",
    className: "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100",
    countClass: "text-amber-600",
  },
  {
    key: "good",
    label: "Good",
    hint: "3",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
    countClass: "text-emerald-600",
  },
  {
    key: "easy",
    label: "Easy",
    hint: "4",
    className: "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100",
    countClass: "text-sky-600",
  },
];

function formatDuration(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

export function StudySession({
  deckId,
  deckName,
  cards,
}: {
  deckId: string;
  deckName: string;
  cards: QuizCard[];
}) {
  const [orderedCards, setOrderedCards] = useState(cards);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [counts, setCounts] = useState<Record<ReviewRating, number>>({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  });
  const [finished, setFinished] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [elapsedMs, setElapsedMs] = useState(0);
  const [, startTransition] = useTransition();
  const ratedIndex = useRef(-1);

  const card = orderedCards[index];
  const reviewed = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const remaining = Math.max(0, orderedCards.length - index);

  const rate = useCallback(
    (rating: ReviewRating) => {
      if (!card || !flipped) return;
      if (ratedIndex.current === index) return;
      ratedIndex.current = index;

      const nextCounts = { ...counts, [rating]: counts[rating] + 1 };
      setCounts(nextCounts);

      if (index === orderedCards.length - 1) {
        const solid = nextCounts.good + nextCounts.easy;
        setElapsedMs(Date.now() - startedAt);
        setFinished(true);
        playComplete();
        if (solid === reviewed + 1) celebrate();
      } else {
        playRate(rating);
        setIndex((value) => value + 1);
        setFlipped(false);
      }

      // Persist in the background: the next card is already on screen, so
      // rating never waits on a server round-trip.
      startTransition(async () => {
        await recordReview(card.id, rating);
      });
    },
    [card, counts, flipped, index, orderedCards.length, reviewed, startedAt],
  );

  // Restore a paused session for this deck (same browser). This is a one-time
  // sync with client-only storage, so the setState calls below are intentional.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(`prepsmarter:study:${deckId}`);
      if (raw) {
        const saved = JSON.parse(raw) as {
          order?: unknown;
          index?: unknown;
          counts?: unknown;
          startedAt?: unknown;
        };
        const order = Array.isArray(saved.order)
          ? saved.order.filter((id): id is string => typeof id === "string")
          : [];
        if (order.length === cards.length) {
          const byId = new Map(cards.map((item) => [item.id, item]));
          const restored = order
            .map((id) => byId.get(id))
            .filter((item): item is QuizCard => Boolean(item));
          if (restored.length === cards.length) {
            const savedIndex = typeof saved.index === "number" ? saved.index : 0;
            const savedCounts = (saved.counts ?? {}) as Record<string, unknown>;
            const asCount = (value: unknown) =>
              typeof value === "number" && value >= 0 ? Math.floor(value) : 0;
            setOrderedCards(restored);
            setIndex(Math.min(Math.max(0, Math.floor(savedIndex)), restored.length - 1));
            setCounts({
              again: asCount(savedCounts.again),
              hard: asCount(savedCounts.hard),
              good: asCount(savedCounts.good),
              easy: asCount(savedCounts.easy),
            });
            if (
              typeof saved.startedAt === "number" &&
              saved.startedAt > 0 &&
              Date.now() - saved.startedAt < 1000 * 60 * 60 * 12
            ) {
              setStartedAt(saved.startedAt);
            }
          }
        }
      }
    } catch {
      // Ignore unreadable/corrupt progress.
    }
    setHydrated(true);
  }, [deckId, cards]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Remember progress so closing and returning resumes at the same card.
  useEffect(() => {
    if (!hydrated) return;
    if (finished) {
      localStorage.removeItem(`prepsmarter:study:${deckId}`);
      return;
    }
    try {
      localStorage.setItem(
        `prepsmarter:study:${deckId}`,
        JSON.stringify({
          order: orderedCards.map((item) => item.id),
          index,
          counts,
          startedAt,
        }),
      );
    } catch {
      // Storage can be unavailable (private mode); resuming is best-effort.
    }
  }, [hydrated, finished, deckId, orderedCards, index, counts, startedAt]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (finished) return;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        setFlipped((value) => !value);
      } else if (["1", "2", "3", "4"].includes(event.key)) {
        const rating = RATINGS[Number(event.key) - 1].key;
        rate(rating);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finished, rate]);

  function restart() {
    setIndex(0);
    setFlipped(false);
    setCounts({ again: 0, hard: 0, good: 0, easy: 0 });
    setFinished(false);
    setStartedAt(Date.now());
    setElapsedMs(0);
    ratedIndex.current = -1;
  }

  if (finished) {
    const solid = counts.good + counts.easy;
    const percent = reviewed > 0 ? Math.round((solid / reviewed) * 100) : 0;
    const perfect = reviewed > 0 && solid === reviewed;

    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percent / 100) * circumference;

    return (
      <div className="anim-slide-up mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-xl items-center">
        <div className="relative w-full overflow-hidden rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <div className="pointer-events-none absolute -left-16 -top-20 size-56 rounded-full bg-emerald-200/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-16 size-56 rounded-full bg-sky-200/40 blur-3xl" />

          <div className="relative">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-400">
              {deckName}
            </p>

            <div className="relative mx-auto mt-5 size-40">
              <svg viewBox="0 0 120 120" className="size-full -rotate-90">
                <defs>
                  <linearGradient id="study-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="55%" stopColor="#14b8a6" />
                    <stop offset="100%" stopColor="#0ea5e9" />
                  </linearGradient>
                </defs>
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#f5f5f4"
                  strokeWidth="11"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="url(#study-ring)"
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  className="anim-ring"
                  style={{ "--ring-start": `${circumference}` } as CSSProperties}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  data-testid="study-solid-percent"
                  className="text-4xl font-semibold leading-none tabular-nums"
                >
                  {percent}%
                </span>
                <span className="mt-1 text-xs font-medium text-stone-400">solid</span>
              </div>
            </div>

            <h2 className="mt-5 text-xl font-semibold tracking-tight">Session complete</h2>
            <p className="mt-1 text-sm text-stone-600">
              You reviewed {reviewed} card{reviewed === 1 ? "" : "s"} from{" "}
              <span className="font-medium">{deckName}</span> in {formatDuration(elapsedMs)}.
            </p>

            <div className="anim-pop mt-5 grid grid-cols-4 gap-2 text-center">
              {RATINGS.map((rating) => (
                <div
                  key={rating.key}
                  className="rounded-xl border border-stone-200 p-2.5"
                >
                  <p
                    className={`text-lg font-semibold tabular-nums ${
                      counts[rating.key] === 0 ? "text-stone-300" : rating.countClass
                    }`}
                  >
                    {counts[rating.key]}
                  </p>
                  <p className="text-[11px] text-stone-500">{rating.label}</p>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs text-stone-500">
              {perfect
                ? "Every card felt solid. Try the quiz to lock it in."
                : "Cards marked Again or Hard are worth another pass soon."}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <button onClick={restart} className={buttonStyles({ variant: "primary" })}>
                <RotateCcw className="size-4" />
                Study again
              </button>
              <Link
                href={`/flashcards/${deckId}`}
                className={buttonStyles({ variant: "secondary" })}
              >
                Back to deck
              </Link>
              {cards.length > 1 && (
                <Link
                  href={`/flashcards/${deckId}/quiz`}
                  className={buttonStyles({ variant: "ghost" })}
                >
                  Take the quiz
                </Link>
              )}
            </div>

            <p className="mt-4 inline-flex items-center gap-1 text-xs text-stone-400">
              <Flame className="size-3 text-orange-400" />
              Today&apos;s streak is safe.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!card) return null;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-xl flex-col">
      <div className="mb-3 flex items-center justify-between gap-3 text-xs text-stone-500">
        <Link href={`/flashcards/${deckId}`} className="truncate hover:text-stone-800">
          {deckName}
        </Link>
        <div className="flex items-center gap-2">
          <span className="tabular-nums">
            {index + 1} / {orderedCards.length}
          </span>
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium tabular-nums text-stone-500">
            {remaining} left
          </span>
          <Link
            href={`/flashcards/${deckId}`}
            aria-label="Exit study session"
            title="Exit — cards you rated are already saved"
            className="grid size-8 place-items-center rounded-full border border-stone-200 bg-white text-stone-400 transition-colors hover:border-stone-300 hover:bg-stone-50 hover:text-stone-700"
          >
            <X className="size-4" />
          </Link>
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-stone-200">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 transition-all duration-500 ease-out"
          style={{
            width: `${((index + (flipped ? 0.5 : 0)) / orderedCards.length) * 100}%`,
          }}
        />
      </div>

      <div className="my-auto lg:my-0">
        <button
          type="button"
          onClick={() => setFlipped((value) => !value)}
        aria-label={
          flipped
            ? `Answer: ${card.back}. Tap to show the question again.`
            : `Question: ${card.front}. Tap to show the answer.`
        }
        className="group mt-5 block w-full [perspective:1400px]"
      >
        <div
          className={`grid transition-transform duration-500 ease-out [transform-style:preserve-3d] motion-reduce:transition-none ${
            flipped ? "[transform:rotateY(180deg)]" : ""
          }`}
        >
          <div
            aria-hidden="true"
            className="col-start-1 row-start-1 flex min-h-72 flex-col items-center justify-center rounded-2xl border border-indigo-100 bg-white px-6 py-10 text-center shadow-sm transition-colors [backface-visibility:hidden] group-hover:border-indigo-200 group-hover:shadow-lg group-hover:shadow-indigo-100/60"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-500">
              Question
            </span>
            <span className="mt-3 whitespace-pre-wrap text-lg font-medium leading-relaxed">
              {card.front}
            </span>
            <span className="mt-6 text-xs text-stone-400">
              Click or press Space to flip
            </span>
          </div>

          <div
            aria-hidden="true"
            className="col-start-1 row-start-1 flex min-h-72 flex-col items-center justify-center rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50/50 px-6 py-10 text-center shadow-sm transition-colors [backface-visibility:hidden] [transform:rotateY(180deg)] group-hover:border-emerald-200 group-hover:shadow-lg group-hover:shadow-emerald-100/60"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
              Answer
            </span>
            <span className="mt-3 whitespace-pre-wrap text-lg font-medium leading-relaxed">
              {card.back}
            </span>
            <span className="mt-6 text-xs text-stone-400">
              How well did you know it? Rate below.
            </span>
          </div>
        </div>
      </button>

      <p
        className={`mt-4 text-center text-xs font-medium ${
          flipped ? "text-stone-500" : "text-stone-400"
        }`}
      >
        {flipped ? "How well did you know it?" : "Flip the card, then rate how it felt."}
      </p>

      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {RATINGS.map((rating) => (
          <button
            key={rating.key}
            type="button"
            disabled={!flipped}
            onClick={() => rate(rating.key)}
            className={`flex flex-col items-center rounded-xl border px-2 py-2.5 text-sm font-medium transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 ${rating.className}`}
          >
            {rating.label}
            <span className="mt-0.5 text-[10px] font-normal opacity-60">
              press {rating.hint}
            </span>
          </button>
        ))}
      </div>

      <p className="mt-3 flex items-center justify-center gap-1 text-xs text-stone-400">
        <Flame className="size-3 text-orange-400" />
        Rating a card keeps your streak alive, even for one card.
      </p>
      </div>
    </div>
  );
}

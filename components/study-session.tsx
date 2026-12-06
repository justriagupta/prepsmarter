"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { recordReview } from "@/app/actions";
import type { ReviewRating } from "@/lib/db/schema";
import type { QuizCard } from "@/lib/quiz";
import { buttonStyles } from "@/lib/ui";

const RATINGS: { key: ReviewRating; label: string; hint: string; className: string }[] = [
  { key: "again", label: "Again", hint: "1", className: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100" },
  { key: "hard", label: "Hard", hint: "2", className: "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100" },
  { key: "good", label: "Good", hint: "3", className: "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" },
  { key: "easy", label: "Easy", hint: "4", className: "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100" },
];

export function StudySession({
  deckId,
  deckName,
  cards,
}: {
  deckId: string;
  deckName: string;
  cards: QuizCard[];
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [counts, setCounts] = useState<Record<ReviewRating, number>>({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  });
  const [finished, setFinished] = useState(false);
  const [pending, startTransition] = useTransition();

  const card = cards[index];
  const reviewed = Object.values(counts).reduce((sum, n) => sum + n, 0);

  const rate = useCallback(
    (rating: ReviewRating) => {
      if (!card || !flipped || pending) return;
      startTransition(async () => {
        await recordReview(card.id, rating);
        setCounts((prev) => ({ ...prev, [rating]: prev[rating] + 1 }));
        if (index === cards.length - 1) {
          setFinished(true);
        } else {
          setIndex((i) => i + 1);
          setFlipped(false);
        }
      });
    },
    [card, cards.length, flipped, index, pending],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (finished) return;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        setFlipped((f) => !f);
      } else if (["1", "2", "3", "4"].includes(event.key)) {
        const rating = RATINGS[Number(event.key) - 1].key;
        rate(rating);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finished, rate]);

  if (finished) {
    const solid = counts.good + counts.easy;
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col items-center rounded-2xl border border-stone-200 bg-white p-8 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <Check className="size-6" />
        </span>
        <h2 className="mt-4 text-xl font-semibold tracking-tight">Session complete</h2>
        <p className="mt-1 text-sm text-stone-600">
          You reviewed {reviewed} card{reviewed === 1 ? "" : "s"} from{" "}
          <span className="font-medium">{deckName}</span>.
        </p>
        <div className="mt-5 grid w-full grid-cols-4 gap-2 text-center">
          {RATINGS.map((rating) => (
            <div key={rating.key} className="rounded-xl border border-stone-200 p-2.5">
              <p className="text-lg font-semibold tabular-nums">{counts[rating.key]}</p>
              <p className="text-[11px] text-stone-500">{rating.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-stone-500">
          {solid === reviewed
            ? "Every card felt solid. Try the quiz to double-check."
            : "Cards marked Again or Hard are worth another pass soon."}
        </p>
        <div className="mt-6 flex gap-2">
          <button
            onClick={() => {
              setIndex(0);
              setFlipped(false);
              setCounts({ again: 0, hard: 0, good: 0, easy: 0 });
              setFinished(false);
            }}
            className={buttonStyles({ variant: "primary" })}
          >
            <RotateCcw className="size-4" />
            Study again
          </button>
          <Link href={`/flashcards/${deckId}`} className={buttonStyles({ variant: "secondary" })}>
            Back to deck
          </Link>
        </div>
      </div>
    );
  }

  if (!card) return null;

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-3 flex items-center justify-between text-xs text-stone-500">
        <Link href={`/flashcards/${deckId}`} className="hover:text-stone-800">
          {deckName}
        </Link>
        <span className="tabular-nums">
          {index + 1} / {cards.length}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-stone-200">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-all duration-300"
          style={{ width: `${((index + (flipped ? 0.5 : 0)) / cards.length) * 100}%` }}
        />
      </div>

      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="mt-5 flex min-h-72 w-full flex-col items-center justify-center rounded-2xl border border-indigo-100 bg-white px-6 py-10 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-100/60"
      >
        <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-500">
          {flipped ? "Answer" : "Question"}
        </span>
        <span className="mt-3 whitespace-pre-wrap text-lg font-medium leading-relaxed">
          {flipped ? card.back : card.front}
        </span>
        {!flipped && (
          <span className="mt-6 text-xs text-stone-400">
            Click or press Space to flip
          </span>
        )}
      </button>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {RATINGS.map((rating) => (
          <button
            key={rating.key}
            type="button"
            disabled={!flipped || pending}
            onClick={() => rate(rating.key)}
            className={`flex flex-col items-center rounded-xl border px-2 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${rating.className}`}
          >
            {rating.label}
            <span className="mt-0.5 text-[10px] font-normal opacity-60">
              press {rating.hint}
            </span>
          </button>
        ))}
      </div>

      <p className="mt-3 flex items-center justify-center gap-1 text-xs text-stone-400">
        <X className="size-3" />
        Rating a card keeps your streak alive, even for one card.
      </p>
    </div>
  );
}

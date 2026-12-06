"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { recordQuizAttempt } from "@/app/actions";
import type { QuizQuestion } from "@/lib/quiz";
import { buttonStyles } from "@/lib/ui";

export function QuizRunner({
  deckId,
  deckName,
  questions,
}: {
  deckId: string;
  deckName: string;
  questions: QuizQuestion[];
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [saved, startTransition] = useTransition();

  const question = questions[index];

  function choose(option: string) {
    if (selected !== null) return;
    setSelected(option);
    if (option === question.answer) setScore((s) => s + 1);
  }

  function next() {
    if (index === questions.length - 1) {
      setFinished(true);
      startTransition(async () => {
        await recordQuizAttempt(deckId, questions.length, score);
      });
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
  }

  function retry() {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
    router.refresh();
  }

  if (finished) {
    const percent = Math.round((score / questions.length) * 100);
    const message =
      percent >= 90
        ? "That material is solid."
        : percent >= 70
          ? "Good shape — review the misses."
          : "Worth another pass through study mode.";

    return (
      <div className="mx-auto flex w-full max-w-xl flex-col items-center rounded-2xl border border-stone-200 bg-white p-8 text-center">
        <p className="text-xs font-medium uppercase tracking-wider text-stone-400">
          {deckName}
        </p>
        <p className="mt-3 text-4xl font-semibold tabular-nums">
          {score}
          <span className="text-lg text-stone-400">/{questions.length}</span>
        </p>
        <p className="mt-1 text-sm text-stone-600">{percent}% correct · {message}</p>
        <div className="mt-6 flex gap-2">
          <button onClick={retry} className={buttonStyles({ variant: "primary" })}>
            <RotateCcw className="size-4" />
            New quiz
          </button>
          <Link href={`/flashcards/${deckId}`} className={buttonStyles({ variant: "secondary" })}>
            Back to deck
          </Link>
          <Link
            href={`/flashcards/${deckId}/study`}
            className={buttonStyles({ variant: "ghost" })}
          >
            Study instead
          </Link>
        </div>
        {saved && <p className="mt-3 text-xs text-stone-400">Saving result…</p>}
      </div>
    );
  }

  if (!question) return null;
  const isCorrect = selected === question.answer;

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-3 flex items-center justify-between gap-3 text-xs text-stone-500">
        <Link href={`/flashcards/${deckId}`} className="truncate hover:text-stone-800">
          {deckName}
        </Link>
        <div className="flex items-center gap-2.5">
          <span className="tabular-nums">
            {index + 1} / {questions.length}
          </span>
          <Link
            href={`/flashcards/${deckId}`}
            aria-label="Exit quiz"
            title="Exit quiz — this attempt won't be recorded"
            className="grid size-8 place-items-center rounded-full border border-stone-200 bg-white text-stone-400 transition-colors hover:border-stone-300 hover:bg-stone-50 hover:text-stone-700"
          >
            <X className="size-4" />
          </Link>
        </div>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-stone-200">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-all duration-300"
          style={{ width: `${(index / questions.length) * 100}%` }}
        />
      </div>

      <div className="mt-5 rounded-2xl border border-stone-200 bg-white p-6">
        <p className="text-xs font-medium uppercase tracking-wider text-stone-400">
          Which answer matches?
        </p>
        <p className="mt-2 whitespace-pre-wrap text-lg font-medium leading-relaxed">
          {question.prompt}
        </p>

        <div className="mt-5 flex flex-col gap-2">
          {question.options.map((option) => {
            const chosen = selected === option;
            const correct = option === question.answer;
            const revealed = selected !== null;
            return (
              <button
                key={option}
                type="button"
                onClick={() => choose(option)}
                disabled={revealed}
                className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                  revealed && correct
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : revealed && chosen && !correct
                      ? "border-rose-300 bg-rose-50 text-rose-800"
                      : revealed
                        ? "border-stone-200 text-stone-500"
                        : "border-stone-200 hover:border-indigo-300 hover:bg-indigo-50/40"
                }`}
              >
                <span className="whitespace-pre-wrap">{option}</span>
                {revealed && correct && <Check className="size-4 shrink-0" />}
                {revealed && chosen && !correct && <X className="size-4 shrink-0" />}
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div className="mt-5 flex items-center justify-between gap-3">
            <p className={`text-sm font-medium ${isCorrect ? "text-emerald-700" : "text-rose-700"}`}>
              {isCorrect ? "Correct." : "Not quite — see the highlighted answer."}
            </p>
            <button onClick={next} className={buttonStyles({ variant: "primary", size: "sm" })}>
              {index === questions.length - 1 ? "See results" : "Next"}
              <ArrowRight className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

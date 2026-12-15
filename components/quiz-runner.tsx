"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { CSSProperties } from "react";
import {
  ArrowRight,
  Check,
  Flame,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { recordQuizAttempt } from "@/app/actions";
import { celebrate } from "@/lib/confetti";
import type { QuizQuestion } from "@/lib/quiz";
import { playComplete, playCorrect, playWrong } from "@/lib/sound";
import { buttonStyles } from "@/lib/ui";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function QuizRunner({
  deckId,
  deckName,
  questions,
  bestPercent,
}: {
  deckId: string;
  deckName: string;
  questions: QuizQuestion[];
  bestPercent: number | null;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [finished, setFinished] = useState(false);
  const [saved, startTransition] = useTransition();

  const question = questions[index];
  const scoreRef = useRef<HTMLSpanElement>(null);

  // Count the final score up from zero. Written straight to the DOM so this
  // stays a pure animation and never triggers a React re-render per frame.
  useEffect(() => {
    if (!finished) return;
    const node = scoreRef.current;
    if (!node) return;

    const target = score;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || target === 0) {
      node.textContent = String(target);
      return;
    }

    let raf = 0;
    const started = performance.now();
    const duration = 900;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      node.textContent = String(Math.round(target * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };

    node.textContent = "0";
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finished, score]);

  function choose(option: string) {
    if (selected !== null || !question) return;
    setSelected(option);

    if (option === question.answer) {
      const nextCombo = combo + 1;
      setScore((value) => value + 1);
      setCombo(nextCombo);
      setBestCombo((value) => Math.max(value, nextCombo));
      playCorrect(nextCombo);
    } else {
      setCombo(0);
      playWrong();
    }
  }

  function next() {
    if (index === questions.length - 1) {
      const percent = Math.round((score / questions.length) * 100);
      setFinished(true);
      playComplete();
      if (percent >= 90) celebrate();
      startTransition(async () => {
        await recordQuizAttempt(deckId, questions.length, score);
      });
      return;
    }
    setIndex((value) => value + 1);
    setSelected(null);
  }

  function retry() {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setFinished(false);
    router.refresh();
  }

  useEffect(() => {
    if (finished) return;

    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (!question) return;

      if (selected === null) {
        const position = Number(event.key);
        if (
          Number.isInteger(position) &&
          position >= 1 &&
          position <= question.options.length
        ) {
          event.preventDefault();
          choose(question.options[position - 1]);
        }
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        next();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (finished) {
    const percent = Math.round((score / questions.length) * 100);
    const previousBest = bestPercent;
    const isNewBest = percent > (previousBest ?? -1) && percent > 0;

    const badge =
      percent === 100
        ? { icon: Trophy, label: "Perfect score", className: "from-amber-400 to-orange-500" }
        : percent >= 90
          ? { icon: Sparkles, label: "Excellent", className: "from-violet-500 to-fuchsia-500" }
          : percent >= 70
            ? { icon: Flame, label: "Solid work", className: "from-emerald-500 to-teal-500" }
            : { icon: Target, label: "Keep going", className: "from-stone-400 to-stone-500" };

    const message =
      percent >= 90
        ? "That material is solid."
        : percent >= 70
          ? "Good shape — review the misses."
          : "Worth another pass through study mode.";

    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percent / 100) * circumference;

    return (
      <div className="anim-slide-up mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-xl items-center">
        <div className="relative w-full overflow-hidden rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <div className="pointer-events-none absolute -left-16 -top-20 size-56 rounded-full bg-indigo-200/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-16 size-56 rounded-full bg-fuchsia-200/40 blur-3xl" />

          <div className="relative">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-400">
              {deckName}
            </p>

            <div className="relative mx-auto mt-5 size-40">
              <svg viewBox="0 0 120 120" className="size-full -rotate-90">
                <defs>
                  <linearGradient id="quiz-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="50%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#ec4899" />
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
                  stroke="url(#quiz-ring)"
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
                  ref={scoreRef}
                  className="text-4xl font-semibold leading-none tabular-nums"
                >
                  {score}
                </span>
                <span className="mt-1 text-xs font-medium text-stone-400">
                  of {questions.length} correct
                </span>
                <span className="mt-1.5 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-stone-600">
                  {percent}%
                </span>
              </div>
            </div>

            <span
              className={`anim-pop mt-5 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm ${badge.className}`}
            >
              <badge.icon className="size-4" />
              {badge.label}
            </span>

            <p className="mt-3 text-sm text-stone-600">{message}</p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
              {isNewBest && (
                <span className="anim-pop inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
                  <Sparkles className="size-3.5" />
                  {previousBest === null ? "First score recorded" : "New personal best"}
                </span>
              )}
              {!isNewBest && previousBest !== null && (
                <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 font-medium text-stone-600">
                  <Trophy className="size-3.5 text-amber-500" />
                  Personal best: {previousBest}%
                </span>
              )}
              {bestCombo >= 2 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 font-medium text-orange-700">
                  <Zap className="size-3.5" />
                  Best run: {bestCombo} in a row
                </span>
              )}
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
              <button onClick={retry} className={buttonStyles({ variant: "primary" })}>
                <RotateCcw className="size-4" />
                New quiz
              </button>
              <Link
                href={`/flashcards/${deckId}`}
                className={buttonStyles({ variant: "secondary" })}
              >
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
        </div>
      </div>
    );
  }

  if (!question) return null;
  const isCorrect = selected === question.answer;
  const revealed = selected !== null;
  const progress = ((index + (revealed ? 1 : 0)) / questions.length) * 100;

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-3 flex items-center justify-between gap-3 text-xs text-stone-500">
        <Link href={`/flashcards/${deckId}`} className="truncate hover:text-stone-800">
          {deckName}
        </Link>
        <div className="flex items-center gap-2.5">
          {combo >= 2 && (
            <span
              key={combo}
              className="anim-pop inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm shadow-orange-500/30"
            >
              <Zap className="size-3.5" />
              {combo} in a row
            </span>
          )}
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

      <div className="h-2 overflow-hidden rounded-full bg-stone-200">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div
        key={index}
        className="anim-slide-up mt-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium uppercase tracking-wider text-stone-400">
            Which answer matches?
          </p>
          <span className="hidden text-[11px] text-stone-300 sm:block">
            press 1–{Math.min(question.options.length, 9)}
          </span>
        </div>
        <p
          data-testid="quiz-prompt"
          className="mt-2 whitespace-pre-wrap text-lg font-medium leading-relaxed"
        >
          {question.prompt}
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          {question.options.map((option, position) => {
            const chosen = selected === option;
            const correct = option === question.answer;

            const state = !revealed
              ? "border-stone-200 bg-white hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50/40 hover:shadow-sm active:translate-y-0"
              : correct
                ? "border-emerald-400 bg-emerald-50 text-emerald-900 shadow-sm shadow-emerald-100"
                : chosen
                  ? "anim-shake border-rose-400 bg-rose-50 text-rose-900"
                  : "border-stone-200 bg-white/60 text-stone-400 opacity-60";

            const badge = !revealed
              ? "border-stone-200 bg-stone-50 text-stone-500 group-hover:border-indigo-300 group-hover:bg-white group-hover:text-indigo-600"
              : correct
                ? "border-emerald-400 bg-emerald-500 text-white"
                : chosen
                  ? "border-rose-400 bg-rose-500 text-white"
                  : "border-stone-200 bg-stone-50 text-stone-400";

            return (
              <button
                key={option}
                type="button"
                data-testid="quiz-option"
                onClick={() => choose(option)}
                disabled={revealed}
                className={`group flex items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left text-sm font-medium transition-all duration-150 disabled:cursor-default ${state}`}
              >
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-lg border text-xs font-semibold transition-colors ${badge}`}
                >
                  {LETTERS[position] ?? position + 1}
                </span>
                <span className="min-w-0 flex-1 whitespace-pre-wrap">{option}</span>
                {revealed && correct && (
                  <Check className="anim-check size-5 shrink-0 text-emerald-600" />
                )}
                {revealed && chosen && !correct && (
                  <X className="anim-check size-5 shrink-0 text-rose-500" />
                )}
              </button>
            );
          })}
        </div>

        {revealed && (
          <div className="anim-rise mt-5 flex items-center justify-between gap-3">
            <p
              className={`text-sm font-medium ${
                isCorrect ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              {isCorrect
                ? combo >= 3
                  ? `Correct — ${combo} in a row.`
                  : "Correct."
                : "Not quite — the highlighted answer is right."}
            </p>
            <button
              onClick={next}
              className={buttonStyles({ variant: "primary", size: "sm" })}
            >
              {index === questions.length - 1 ? "See results" : "Next"}
              <ArrowRight className="size-3.5" />
            </button>
          </div>
        )}
      </div>

      {!revealed && (
        <p className="mt-4 text-center text-xs text-stone-400">
          Pick an answer — keyboard shortcuts work too.
        </p>
      )}
    </div>
  );
}

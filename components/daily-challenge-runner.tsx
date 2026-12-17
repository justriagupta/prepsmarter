"use client";

import Link from "next/link";
import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import type { CSSProperties } from "react";
import {
  ArrowRight,
  Brain,
  Check,
  Flame,
  Layers,
  ListChecks,
  PenLine,
  Shuffle,
  Sparkles,
  Target,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { completeDailyChallenge, recordReview } from "@/app/actions";
import { celebrate } from "@/lib/confetti";
import {
  CHALLENGE_TYPE_LABELS,
  isFillCorrect,
  type ChallengeSource,
  type DailyChallengeItem,
  type DailyChallengeItemType,
  type FillBlankItem,
  type FlashcardItem,
  type MatchingItem,
  type MultipleChoiceItem,
} from "@/lib/challenge";
import { courseColor } from "@/lib/colors";
import type { ReviewRating } from "@/lib/db/schema";
import { playComplete, playCorrect, playWrong } from "@/lib/sound";
import { buttonStyles } from "@/lib/ui";

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const RATING_KEYS: ReviewRating[] = ["again", "hard", "good", "easy"];

const RATINGS: {
  key: ReviewRating;
  label: string;
  hint: string;
  className: string;
}[] = [
  {
    key: "again",
    label: "Again",
    hint: "1",
    className: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
  },
  {
    key: "hard",
    label: "Hard",
    hint: "2",
    className: "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100",
  },
  {
    key: "good",
    label: "Good",
    hint: "3",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
  },
  {
    key: "easy",
    label: "Easy",
    hint: "4",
    className: "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100",
  },
];

const TYPE_ICONS: Record<DailyChallengeItemType, typeof ListChecks> = {
  "multiple-choice": ListChecks,
  "fill-blank": PenLine,
  matching: Shuffle,
  flashcard: Layers,
};

type QuestionProps<T extends DailyChallengeItem> = {
  item: T;
  isLast: boolean;
  onResolve: (correct: boolean) => void;
  onNext: () => void;
  saveReview: (cardId: string, rating: ReviewRating) => void;
};

function SourceChip({ source }: { source: ChallengeSource }) {
  const c = courseColor(source.courseColor ?? "violet");
  const label = source.courseName ?? source.deckName;
  return (
    <span
      title={source.deckName}
      className={`inline-flex max-w-[60%] items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${c.chip}`}
    >
      <span className={`size-1.5 shrink-0 rounded-full ${c.dot}`} />
      <span className="truncate">{label}</span>
    </span>
  );
}

function QuestionHeader({
  type,
  source,
}: {
  type: DailyChallengeItemType;
  source: ChallengeSource;
}) {
  const Icon = TYPE_ICONS[type];
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-400">
        <Icon className="size-3.5 text-violet-500" />
        {CHALLENGE_TYPE_LABELS[type]}
      </p>
      <SourceChip source={source} />
    </div>
  );
}

function MultipleChoiceQuestion({
  item,
  isLast,
  onResolve,
  onNext,
  saveReview,
}: QuestionProps<MultipleChoiceItem>) {
  const [selected, setSelected] = useState<string | null>(null);
  const revealed = selected !== null;
  const isCorrect = selected === item.answer;

  const choose = useCallback(
    (option: string) => {
      if (selected !== null) return;
      setSelected(option);
      const ok = option === item.answer;
      saveReview(item.cardId, ok ? "good" : "again");
      onResolve(ok);
    },
    [item.answer, item.cardId, onResolve, saveReview, selected],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (!revealed) {
        const position = Number(event.key);
        if (
          Number.isInteger(position) &&
          position >= 1 &&
          position <= item.options.length
        ) {
          event.preventDefault();
          choose(item.options[position - 1]);
        }
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onNext();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, item.options, onNext, revealed]);

  return (
    <div>
      <QuestionHeader type="multiple-choice" source={item.source} />
      <p className="mt-2 whitespace-pre-wrap text-lg font-medium leading-relaxed">
        {item.prompt}
      </p>
      <p className="mt-1 text-xs text-stone-500">
        Pick the answer that matches.{" "}
        <span className="hidden sm:inline">Keys 1–{item.options.length} work too.</span>
      </p>

      <div className="mt-5 flex flex-col gap-2.5">
        {item.options.map((option, position) => {
          const chosen = selected === option;
          const correct = option === item.answer;
          const state = !revealed
            ? "border-stone-200 bg-white hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50/40 hover:shadow-sm active:translate-y-0"
            : correct
              ? "border-emerald-400 bg-emerald-50 text-emerald-900 shadow-sm shadow-emerald-100"
              : chosen
                ? "anim-shake border-rose-400 bg-rose-50 text-rose-900"
                : "border-stone-200 bg-white/60 text-stone-400 opacity-60";
          const badge = !revealed
            ? "border-stone-200 bg-stone-50 text-stone-500 group-hover:border-violet-300 group-hover:bg-white group-hover:text-violet-600"
            : correct
              ? "border-emerald-400 bg-emerald-500 text-white"
              : chosen
                ? "border-rose-400 bg-rose-500 text-white"
                : "border-stone-200 bg-stone-50 text-stone-400";

          return (
            <button
              key={option}
              type="button"
              data-testid="challenge-option"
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
            {isCorrect ? "Correct." : "Not quite — the highlighted answer is right."}
          </p>
          <button
            type="button"
            data-testid="challenge-next"
            onClick={onNext}
            className={buttonStyles({ variant: "primary", size: "sm" })}
          >
            {isLast ? "See results" : "Next"}
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

function FillBlankQuestion({
  item,
  isLast,
  onResolve,
  onNext,
  saveReview,
}: QuestionProps<FillBlankItem>) {
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState(false);
  const correct = isFillCorrect(value, item.answer);

  function submit() {
    if (checked || !value.trim()) return;
    const ok = isFillCorrect(value, item.answer);
    setChecked(true);
    saveReview(item.cardId, ok ? "good" : "again");
    onResolve(ok);
  }

  useEffect(() => {
    if (!checked) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        onNext();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [checked, onNext]);

  const parts = item.sentence.split("_____");

  return (
    <div>
      <QuestionHeader type="fill-blank" source={item.source} />
      <p className="mt-2 text-xs font-medium uppercase tracking-wider text-stone-400">
        {item.prompt}
      </p>
      <p className="mt-2 text-lg font-medium leading-loose">
        {parts.map((part, index) => (
          <Fragment key={index}>
            {part}
            {index < parts.length - 1 && (
              <span
                aria-label="blank"
                className={`mx-0.5 inline-block min-w-16 border-b-2 align-baseline ${
                  checked
                    ? correct
                      ? "border-emerald-500"
                      : "border-rose-400"
                    : "border-violet-400"
                }`}
              >
                &nbsp;
              </span>
            )}
          </Fragment>
        ))}
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!checked) submit();
          else onNext();
        }}
        className="mt-5"
      >
        <label
          htmlFor={`fill-${item.id}`}
          className="text-xs font-medium uppercase tracking-wider text-stone-400"
        >
          Your answer
        </label>
        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          <input
            id={`fill-${item.id}`}
            data-testid="challenge-fill-input"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            disabled={checked}
            placeholder="Type the missing word…"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className={`h-11 min-w-0 flex-1 rounded-xl border-2 bg-white px-3.5 text-sm outline-none transition-colors disabled:bg-stone-50 ${
              checked
                ? correct
                  ? "border-emerald-400 text-emerald-900"
                  : "anim-shake border-rose-400 text-rose-900"
                : "border-stone-200 focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            }`}
          />
          {!checked ? (
            <button
              type="submit"
              data-testid="challenge-check"
              disabled={!value.trim()}
              className={buttonStyles({ variant: "primary", className: "h-11" })}
            >
              Check
            </button>
          ) : (
            <button
              type="button"
              data-testid="challenge-next"
              onClick={onNext}
              className={buttonStyles({ variant: "primary", className: "h-11" })}
            >
              {isLast ? "See results" : "Next"}
              <ArrowRight className="size-3.5" />
            </button>
          )}
        </div>

        {checked && (
          <p
            className={`anim-rise mt-3 text-sm font-medium ${
              correct ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {correct ? "Correct." : `Not quite — the answer is “${item.answer}”.`}
          </p>
        )}
      </form>
    </div>
  );
}

function MatchingQuestion({
  item,
  isLast,
  onResolve,
  onNext,
  saveReview,
}: QuestionProps<MatchingItem>) {
  const [selected, setSelected] = useState<{
    side: "term" | "definition";
    id: string;
  } | null>(null);
  const [matched, setMatched] = useState<Set<string>>(() => new Set());
  const [mistakes, setMistakes] = useState<Set<string>>(() => new Set());
  const [wrong, setWrong] = useState<{ termId: string; defId: string } | null>(null);
  const resolvedRef = useRef(false);

  useEffect(() => {
    if (!wrong) return;
    const timer = window.setTimeout(() => setWrong(null), 500);
    return () => window.clearTimeout(timer);
  }, [wrong]);

  function pick(side: "term" | "definition", id: string) {
    if (matched.has(id)) return;
    if (!selected) {
      setSelected({ side, id });
      return;
    }
    if (selected.side === side) {
      setSelected({ side, id });
      return;
    }

    const termId = side === "term" ? id : selected.id;
    const defId = side === "definition" ? id : selected.id;

    if (termId === defId) {
      const hadMistake = mistakes.has(termId);
      const nextMatched = new Set(matched);
      nextMatched.add(termId);
      setMatched(nextMatched);
      setSelected(null);
      saveReview(termId, hadMistake ? "hard" : "good");
      if (nextMatched.size === item.pairs.length) {
        if (!resolvedRef.current) {
          resolvedRef.current = true;
          onResolve(mistakes.size === 0);
        }
      } else {
        playCorrect(0);
      }
      return;
    }

    const nextMistakes = new Set(mistakes);
    nextMistakes.add(termId);
    nextMistakes.add(defId);
    setMistakes(nextMistakes);
    setSelected(null);
    setWrong({ termId, defId });
    playWrong();
  }

  const allMatched = matched.size === item.pairs.length;
  const buttonClass = (id: string, isWrong: boolean, isSelected: boolean) => {
    if (matched.has(id)) {
      return "border-emerald-400 bg-emerald-50 text-emerald-900 opacity-80";
    }
    if (isWrong) return "anim-shake border-rose-400 bg-rose-50 text-rose-900";
    if (isSelected) {
      return "border-violet-400 bg-violet-50 text-violet-900 shadow-sm ring-4 ring-violet-100";
    }
    return "border-stone-200 bg-white hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50/40 hover:shadow-sm active:translate-y-0";
  };

  return (
    <div>
      <QuestionHeader type="matching" source={item.source} />
      <p className="mt-2 text-lg font-medium">Match each term with its answer</p>
      <p className="mt-1 text-xs text-stone-500">
        Tap a term, then its match. {matched.size} of {item.pairs.length} matched.
      </p>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Terms
          </p>
          {item.pairs.map((pair) => {
            const isMatched = matched.has(pair.cardId);
            const isSelected =
              selected?.side === "term" && selected.id === pair.cardId;
            const isWrong = wrong?.termId === pair.cardId;
            return (
              <button
                key={pair.cardId}
                type="button"
                data-testid="challenge-match-term"
                disabled={isMatched}
                onClick={() => pick("term", pair.cardId)}
                className={`flex items-center gap-2 rounded-2xl border-2 px-3.5 py-3 text-left text-sm font-medium transition-all duration-150 disabled:cursor-default ${buttonClass(
                  pair.cardId,
                  isWrong,
                  isSelected,
                )}`}
              >
                <span className="min-w-0 flex-1 whitespace-pre-wrap">{pair.front}</span>
                {isMatched && <Check className="anim-check size-4 shrink-0 text-emerald-600" />}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Matches
          </p>
          {item.rightOrder.map((pairIndex, position) => {
            const pair = item.pairs[pairIndex];
            if (!pair) return null;
            const isMatched = matched.has(pair.cardId);
            const isSelected =
              selected?.side === "definition" && selected.id === pair.cardId;
            const isWrong = wrong?.defId === pair.cardId;
            return (
              <button
                key={`${pair.cardId}-${position}`}
                type="button"
                data-testid="challenge-match-definition"
                disabled={isMatched}
                onClick={() => pick("definition", pair.cardId)}
                className={`flex items-center gap-2 rounded-2xl border-2 px-3.5 py-3 text-left text-sm font-medium transition-all duration-150 disabled:cursor-default ${buttonClass(
                  pair.cardId,
                  isWrong,
                  isSelected,
                )}`}
              >
                <span className="min-w-0 flex-1 whitespace-pre-wrap">{pair.back}</span>
                {isMatched && <Check className="anim-check size-4 shrink-0 text-emerald-600" />}
              </button>
            );
          })}
        </div>
      </div>

      {allMatched && (
        <div className="anim-rise mt-5 flex items-center justify-between gap-3">
          <p
            className={`text-sm font-medium ${
              mistakes.size === 0 ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            {mistakes.size === 0
              ? "All matched — clean sweep."
              : "All matched — a couple needed a second look."}
          </p>
          <button
            type="button"
            data-testid="challenge-next"
            onClick={onNext}
            className={buttonStyles({ variant: "primary", size: "sm" })}
          >
            {isLast ? "See results" : "Next"}
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

function FlashcardQuestion({
  item,
  isLast,
  onResolve,
  onNext,
  saveReview,
}: QuestionProps<FlashcardItem>) {
  const [flipped, setFlipped] = useState(false);
  const [rated, setRated] = useState<ReviewRating | null>(null);
  const ratedRef = useRef(false);

  const rate = useCallback(
    (rating: ReviewRating) => {
      if (!flipped || ratedRef.current) return;
      ratedRef.current = true;
      setRated(rating);
      saveReview(item.cardId, rating);
      onResolve(rating === "good" || rating === "easy");
    },
    [flipped, item.cardId, onResolve, saveReview],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const onControl = target?.closest("button, a, input, textarea, select") != null;

      if (event.key === " " || event.key === "Enter") {
        if (onControl) return;
        event.preventDefault();
        if (rated) onNext();
        else setFlipped((value) => !value);
      } else if (["1", "2", "3", "4"].includes(event.key)) {
        event.preventDefault();
        rate(RATING_KEYS[Number(event.key) - 1]);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNext, rate, rated]);

  return (
    <div>
      <QuestionHeader type="flashcard" source={item.source} />
      <p className="mt-2 text-lg font-medium">Do you remember?</p>
      <p className="mt-1 text-xs text-stone-500">
        Flip the card, then rate how it felt.
      </p>

      <button
        type="button"
        data-testid="challenge-flashcard"
        onClick={() => {
          if (!rated) setFlipped((value) => !value);
        }}
        aria-label={
          flipped
            ? `Answer: ${item.back}. Tap to show the question again.`
            : `Question: ${item.front}. Tap to show the answer.`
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
            className="col-start-1 row-start-1 flex min-h-60 flex-col items-center justify-center rounded-2xl border border-violet-100 bg-white px-6 py-8 text-center shadow-sm transition-colors [backface-visibility:hidden] group-hover:border-violet-200 group-hover:shadow-lg group-hover:shadow-violet-100/60"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-500">
              Question
            </span>
            <span className="mt-3 whitespace-pre-wrap text-lg font-medium leading-relaxed">
              {item.front}
            </span>
            <span className="mt-5 text-xs text-stone-400">
              Click or press Space to flip
            </span>
          </div>

          <div
            aria-hidden="true"
            className="col-start-1 row-start-1 flex min-h-60 flex-col items-center justify-center rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50/50 px-6 py-8 text-center shadow-sm transition-colors [backface-visibility:hidden] [transform:rotateY(180deg)] group-hover:border-emerald-200 group-hover:shadow-lg group-hover:shadow-emerald-100/60"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
              Answer
            </span>
            <span className="mt-3 whitespace-pre-wrap text-lg font-medium leading-relaxed">
              {item.back}
            </span>
            <span className="mt-5 text-xs text-stone-400">
              How well did you know it? Rate below.
            </span>
          </div>
        </div>
      </button>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {RATINGS.map((rating) => (
          <button
            key={rating.key}
            type="button"
            data-testid={`challenge-rate-${rating.key}`}
            disabled={!flipped || rated !== null}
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

      {rated && (
        <div className="anim-rise mt-4 flex items-center justify-between gap-3">
          <p
            className={`text-sm font-medium ${
              rated === "good" || rated === "easy"
                ? "text-emerald-700"
                : "text-amber-700"
            }`}
          >
            {rated === "easy"
              ? "Easy — you'll see it less often."
              : rated === "good"
                ? "Good — scheduled for review."
                : rated === "hard"
                  ? "Hard — we'll bring it back soon."
                  : "Again — it will come back soon."}
          </p>
          <button
            type="button"
            data-testid="challenge-next"
            onClick={onNext}
            className={buttonStyles({ variant: "primary", size: "sm" })}
          >
            {isLast ? "See results" : "Next"}
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function DailyChallengeRunner({
  day,
  items,
  initialCompleted,
  initialCorrect,
}: {
  day: string;
  items: DailyChallengeItem[];
  initialCompleted: boolean;
  initialCorrect: number;
}) {
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(initialCompleted ? initialCorrect : 0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [finished, setFinished] = useState(initialCompleted);
  const [hydrated, setHydrated] = useState(initialCompleted);
  const [, startTransition] = useTransition();
  const storageKey = `prepsmarter:daily:${day}`;
  const item = items[index];

  // Restore today's in-progress challenge. One-time sync with client-only
  // storage, so the setState calls below are intentional.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (initialCompleted) return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as {
          index?: unknown;
          correct?: unknown;
          combo?: unknown;
          bestCombo?: unknown;
        };
        const savedIndex =
          typeof saved.index === "number" && Number.isFinite(saved.index)
            ? Math.floor(saved.index)
            : 0;
        const nextIndex = Math.min(Math.max(0, savedIndex), items.length - 1);
        const savedCorrect =
          typeof saved.correct === "number" && Number.isFinite(saved.correct)
            ? Math.max(0, Math.floor(saved.correct))
            : 0;
        setIndex(nextIndex);
        setCorrect(Math.min(savedCorrect, nextIndex));
        setCombo(
          typeof saved.combo === "number" && Number.isFinite(saved.combo)
            ? Math.max(0, Math.floor(saved.combo))
            : 0,
        );
        setBestCombo(
          typeof saved.bestCombo === "number" && Number.isFinite(saved.bestCombo)
            ? Math.max(0, Math.floor(saved.bestCombo))
            : 0,
        );
      }
    } catch {
      // Ignore unreadable progress and start fresh.
    }
    setHydrated(true);
  }, [initialCompleted, items.length, storageKey]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Keep progress in the browser so closing the page mid-challenge resumes.
  useEffect(() => {
    if (!hydrated || finished) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ index, correct, combo, bestCombo }),
      );
    } catch {
      // Storage can be unavailable (private mode); resuming is best-effort.
    }
  }, [hydrated, finished, storageKey, index, correct, combo, bestCombo]);

  const saveReview = useCallback(
    (cardId: string, rating: ReviewRating) => {
      startTransition(async () => {
        await recordReview(cardId, rating);
      });
    },
    [startTransition],
  );

  const resolve = useCallback(
    (isCorrect: boolean) => {
      const nextCombo = isCorrect ? combo + 1 : 0;
      setCorrect((value) => value + (isCorrect ? 1 : 0));
      setCombo(nextCombo);
      setBestCombo((value) => Math.max(value, nextCombo));
      if (isCorrect) playCorrect(nextCombo);
      else playWrong();
    },
    [combo],
  );

  function next() {
    if (index >= items.length - 1) {
      const total = items.length;
      const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
      setFinished(true);
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // Ignore storage failures on completion.
      }
      playComplete();
      if (percent >= 80) celebrate();
      startTransition(async () => {
        await completeDailyChallenge({ total, correct });
      });
      return;
    }
    setIndex((value) => value + 1);
  }

  if (finished) {
    const total = items.length;
    const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
    const badge =
      percent === 100
        ? { icon: Trophy, label: "Perfect mix", className: "from-amber-400 to-orange-500" }
        : percent >= 80
          ? { icon: Sparkles, label: "Sharp work", className: "from-emerald-500 to-teal-500" }
          : percent >= 60
            ? { icon: Flame, label: "Solid effort", className: "from-sky-500 to-cyan-500" }
            : { icon: Target, label: "Keep going", className: "from-stone-400 to-stone-500" };

    const ring =
      percent === 100
        ? { from: "#f59e0b", to: "#f97316" }
        : percent >= 80
          ? { from: "#10b981", to: "#14b8a6" }
          : percent >= 60
            ? { from: "#0ea5e9", to: "#06b6d4" }
            : { from: "#f43f5e", to: "#fb7185" };

    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percent / 100) * circumference;

    return (
      <div className="anim-slide-up mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-xl items-center">
        <div className="relative w-full overflow-hidden rounded-3xl border border-stone-200/90 bg-gradient-to-br from-white via-white to-amber-50/60 p-8 text-center shadow-sm">
          <div className="pointer-events-none absolute -left-16 -top-20 size-56 rounded-full bg-amber-200/50 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-16 size-56 rounded-full bg-emerald-200/40 blur-3xl" />

          <div className="relative">
            <p className="text-xs font-medium uppercase tracking-wider text-violet-600">
              Daily Challenge
            </p>

            <div className="relative mx-auto mt-5 size-40">
              <svg viewBox="0 0 120 120" className="size-full -rotate-90">
                <defs>
                  <linearGradient id="challenge-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={ring.from} />
                    <stop offset="100%" stopColor={ring.to} />
                  </linearGradient>
                </defs>
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#e7e5e4"
                  strokeWidth="11"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="url(#challenge-ring)"
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  className="anim-ring"
                  style={{ "--ring-start": `${circumference}` } as CSSProperties}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-semibold leading-none tabular-nums">
                  {correct}
                </span>
                <span className="mt-1 text-xs font-medium text-stone-400">
                  of {total} correct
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

            <h1 className="mt-3 text-xl font-semibold tracking-tight">
              Daily Challenge complete
            </h1>
            <p
              data-testid="challenge-result"
              className="mt-1 text-sm font-medium text-stone-700"
            >
              You got {correct} of {total} correct.
            </p>
            <p className="mt-1 text-sm text-stone-600">
              {percent === 100
                ? "A perfect run across every format."
                : percent >= 80
                  ? "Strong work — the trickier cards will come back sooner."
                  : "Nice start — harder cards are scheduled to return sooner."}
            </p>

            {bestCombo >= 2 && (
              <span className="mt-4 inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700">
                <Zap className="size-3.5" />
                Best run: {bestCombo} in a row
              </span>
            )}

            <p className="mt-4 text-xs text-stone-500">
              Your reviews are scheduled and today&apos;s streak is safe. Come back
              tomorrow for a fresh mix across your subjects.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <Link href="/dashboard" className={buttonStyles({ variant: "primary" })}>
                Back to dashboard
              </Link>
              <Link href="/flashcards" className={buttonStyles({ variant: "secondary" })}>
                Study flashcards
              </Link>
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

  if (!hydrated || !item) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-xl items-center justify-center text-sm text-stone-400">
        Preparing today&apos;s challenge…
      </div>
    );
  }

  const isLast = index === items.length - 1;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-xl flex-col">
      <div className="mb-3 flex items-center justify-between gap-3 text-xs text-stone-500">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 truncate font-medium hover:text-stone-800"
        >
          <Brain className="size-4 text-violet-500" />
          Daily Challenge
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
          <span data-testid="challenge-progress" className="tabular-nums">
            {index + 1} / {items.length}
          </span>
          <Link
            href="/dashboard"
            aria-label="Exit Daily Challenge"
            title="Exit — your progress is saved for today"
            className="grid size-8 place-items-center rounded-full border border-stone-200 bg-white text-stone-400 transition-colors hover:border-stone-300 hover:bg-stone-50 hover:text-stone-700"
          >
            <X className="size-4" />
          </Link>
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-stone-200">
        <div
          className="h-full rounded-full bg-violet-500 transition-all duration-500 ease-out"
          style={{ width: `${((index + 0.15) / items.length) * 100}%` }}
        />
      </div>

      <div
        key={item.id}
        data-testid="challenge-question"
        data-challenge-type={item.type}
        className="anim-slide-up mt-5 rounded-3xl border border-stone-200/90 bg-gradient-to-br from-white via-white to-amber-50/40 p-6 shadow-sm"
      >
        {item.type === "multiple-choice" && (
          <MultipleChoiceQuestion
            item={item}
            isLast={isLast}
            onResolve={resolve}
            onNext={next}
            saveReview={saveReview}
          />
        )}
        {item.type === "fill-blank" && (
          <FillBlankQuestion
            item={item}
            isLast={isLast}
            onResolve={resolve}
            onNext={next}
            saveReview={saveReview}
          />
        )}
        {item.type === "matching" && (
          <MatchingQuestion
            item={item}
            isLast={isLast}
            onResolve={resolve}
            onNext={next}
            saveReview={saveReview}
          />
        )}
        {item.type === "flashcard" && (
          <FlashcardQuestion
            item={item}
            isLast={isLast}
            onResolve={resolve}
            onNext={next}
            saveReview={saveReview}
          />
        )}
      </div>

      <p className="mt-3 text-center text-xs text-stone-400">
        Mixed review across your decks — harder cards come back sooner.
      </p>
    </div>
  );
}

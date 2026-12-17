export type SrsRating = "again" | "hard" | "good" | "easy";

export type CardScheduleState = {
  ease: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  dueAt: Date;
};

export const DEFAULT_EASE = 2.5;
const MIN_EASE = 1.3;
const MAX_EASE = 3;

const DAY_MS = 24 * 60 * 60 * 1000;
const RELEARN_MS = 10 * 60 * 1000;

function roundEase(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * A compact SM-2-style scheduler. Easy cards move further out; Again resets
 * the streak and brings the card back the same day. Purely functional so the
 * schedule is easy to test and the action only has to persist the result.
 */
export function nextSchedule(
  previous: CardScheduleState | null,
  rating: SrsRating,
  now: Date = new Date(),
): CardScheduleState {
  const prev = previous ?? {
    ease: DEFAULT_EASE,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
    dueAt: now,
  };

  let ease = prev.ease;
  let intervalDays = prev.intervalDays;
  let repetitions = prev.repetitions;
  let lapses = prev.lapses;
  let dueAt: Date;

  switch (rating) {
    case "again": {
      ease = Math.max(MIN_EASE, ease - 0.2);
      intervalDays = 0;
      repetitions = 0;
      lapses += 1;
      dueAt = new Date(now.getTime() + RELEARN_MS);
      break;
    }
    case "hard": {
      ease = Math.max(MIN_EASE, ease - 0.15);
      repetitions += 1;
      intervalDays =
        prev.repetitions === 0
          ? 1
          : Math.max(1, Math.ceil(prev.intervalDays * 1.2));
      dueAt = new Date(now.getTime() + intervalDays * DAY_MS);
      break;
    }
    case "good": {
      repetitions += 1;
      intervalDays =
        prev.repetitions === 0
          ? 1
          : prev.repetitions === 1
            ? 3
            : Math.max(1, Math.round(prev.intervalDays * ease));
      dueAt = new Date(now.getTime() + intervalDays * DAY_MS);
      break;
    }
    case "easy": {
      ease = Math.min(MAX_EASE, ease + 0.15);
      repetitions += 1;
      intervalDays =
        prev.repetitions === 0
          ? 2
          : Math.max(1, Math.round(prev.intervalDays * ease * 1.3));
      dueAt = new Date(now.getTime() + intervalDays * DAY_MS);
      break;
    }
  }

  return {
    ease: roundEase(ease),
    intervalDays,
    repetitions,
    lapses,
    dueAt,
  };
}

/** A wrong multiple-choice or fill-in answer is treated like "Again". */
export function ratingForResult(correct: boolean): SrsRating {
  return correct ? "good" : "again";
}

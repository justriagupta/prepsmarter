import { addDays, dayKey, lastNDays } from "@/lib/date";

export type StreakSummary = {
  current: number;
  longest: number;
  studiedToday: boolean;
  week: { day: string; active: boolean }[];
};

/** Streak is derived from the set of active days, so it is always consistent. */
export function summarizeStreak(days: Iterable<string>, today: string = dayKey()): StreakSummary {
  const set = new Set(days);

  let current = 0;
  let cursor = set.has(today) ? today : addDays(today, -1);
  while (set.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }

  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of [...set].sort()) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = day;
  }

  return {
    current,
    longest,
    studiedToday: set.has(today),
    week: lastNDays(7, today).map((day) => ({ day, active: set.has(day) })),
  };
}

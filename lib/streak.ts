import { addDays, dayKey, lastNDays } from "@/lib/date";

export type StreakSummary = {
  current: number;
  longest: number;
  studiedToday: boolean;
  week: { day: string; active: boolean }[];
};

export type StreakTierKey = "cold" | "ember" | "blaze" | "wildfire";

export type StreakTier = {
  key: StreakTierKey;
  name: string;
  /** The day count where this tier begins. */
  floor: number;
  /** Day count for the next tier, or null at the top. */
  nextAt: number | null;
  nextName: string | null;
  /** 0–1 progress from this tier's floor to the next tier. */
  progress: number;
  daysToNext: number | null;
};

/**
 * The flame changes shape at 7 and 30 days, so a two-week streak looks and
 * feels different from a three-day one. The name is shown in the card.
 */
export function streakTier(current: number): StreakTier {
  const days = Math.max(0, Math.floor(current));

  if (days === 0) {
    return {
      key: "cold",
      name: "No streak yet",
      floor: 0,
      nextAt: 1,
      nextName: "Ember",
      progress: 0,
      daysToNext: 1,
    };
  }

  if (days < 7) {
    return {
      key: "ember",
      name: "Ember",
      floor: 1,
      nextAt: 7,
      nextName: "Blaze",
      progress: days / 7,
      daysToNext: 7 - days,
    };
  }

  if (days < 30) {
    return {
      key: "blaze",
      name: "Blaze",
      floor: 7,
      nextAt: 30,
      nextName: "Wildfire",
      progress: (days - 7) / (30 - 7),
      daysToNext: 30 - days,
    };
  }

  return {
    key: "wildfire",
    name: "Wildfire",
    floor: 30,
    nextAt: null,
    nextName: null,
    progress: 1,
    daysToNext: null,
  };
}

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

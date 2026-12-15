/**
 * A daily goal is deliberately small: three actions is enough to open the app
 * on a busy day, which is what keeps a streak alive.
 */
export const DAILY_GOAL = 3;

export type DailyGoalSummary = {
  done: number;
  goal: number;
  remaining: number;
  complete: boolean;
  /** 0–1, capped, so a big day never overfills the ring. */
  percent: number;
};

export function summarizeGoal(done: number, goal: number = DAILY_GOAL): DailyGoalSummary {
  const safeDone = Math.max(0, Math.floor(done));
  const safeGoal = Math.max(1, Math.floor(goal));

  return {
    done: safeDone,
    goal: safeGoal,
    remaining: Math.max(0, safeGoal - safeDone),
    complete: safeDone >= safeGoal,
    percent: Math.min(1, safeDone / safeGoal),
  };
}

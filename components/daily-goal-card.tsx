import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import type { DailyGoalSummary } from "@/lib/goal";

export type GoalBreakdown = {
  reviews: number;
  quizzes: number;
  tasks: number;
};

function activityLabel({ reviews, quizzes, tasks }: GoalBreakdown) {
  const parts: string[] = [];
  if (reviews > 0) parts.push(`${reviews} card${reviews === 1 ? "" : "s"} reviewed`);
  if (quizzes > 0) parts.push(`${quizzes} quiz${quizzes === 1 ? "" : "zes"}`);
  if (tasks > 0) parts.push(`${tasks} task${tasks === 1 ? "" : "s"} done`);
  return parts.join(" · ");
}

const SIZE = 88;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function GoalRing({ goal }: { goal: DailyGoalSummary }) {
  const offset = CIRCUMFERENCE * (1 - goal.percent);
  const gradientId = goal.complete ? "goal-ring-complete" : "goal-ring-active";

  return (
    <div
      className="relative grid shrink-0 place-items-center"
      style={{ width: SIZE, height: SIZE }}
      data-testid="daily-goal-ring"
      role="img"
      aria-label={
        goal.complete ? "Daily goal complete" : `${goal.done} of ${goal.goal} daily actions complete`
      }
    >
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="-rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            {goal.complete ? (
              <>
                <stop offset="0%" stopColor="var(--color-emerald-500)" />
                <stop offset="100%" stopColor="var(--color-teal-400)" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="var(--color-indigo-500)" />
                <stop offset="55%" stopColor="var(--color-violet-500)" />
                <stop offset="100%" stopColor="var(--color-fuchsia-500)" />
              </>
            )}
          </linearGradient>
        </defs>
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--color-stone-200)"
          strokeWidth={STROKE}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          className="anim-ring"
          style={
            {
              "--ring-start": CIRCUMFERENCE,
            } as React.CSSProperties
          }
        />
      </svg>
      <div className="absolute flex flex-col items-center leading-none">
        <span className="text-2xl font-semibold tabular-nums text-stone-900">
          {Math.min(goal.done, goal.goal)}
        </span>
        <span className="mt-1 text-[10px] font-medium uppercase tracking-wide text-stone-500">
          of {goal.goal}
        </span>
      </div>
      {goal.complete && (
        <span className="anim-check absolute right-0 top-0 grid size-5 place-items-center rounded-full bg-emerald-500 text-white shadow-sm">
          <Check className="size-3" strokeWidth={3} />
        </span>
      )}
    </div>
  );
}

export function DailyGoalCard({
  goal,
  breakdown,
}: {
  goal: DailyGoalSummary;
  breakdown: GoalBreakdown;
}) {
  const activity = activityLabel(breakdown);

  return (
    <section
      aria-labelledby="daily-goal-title"
      className={`relative flex h-full flex-col justify-center overflow-hidden rounded-2xl border p-4 ${
        goal.complete
          ? "border-emerald-200 bg-gradient-to-br from-emerald-50 via-teal-50 to-white"
          : "border-indigo-200 bg-gradient-to-br from-indigo-50 via-violet-50 to-white"
      }`}
    >
      <div
        className={`pointer-events-none absolute -right-8 -top-10 size-28 rounded-full blur-2xl ${
          goal.complete ? "bg-emerald-300/30" : "bg-violet-300/30"
        }`}
      />

      <div className="relative flex w-full items-center gap-4">
        <GoalRing goal={goal} />

        <div className="min-w-0 flex-1">
          <h2
            id="daily-goal-title"
            className={`text-xs font-medium uppercase tracking-wide ${
              goal.complete ? "text-emerald-700" : "text-indigo-600"
            }`}
          >
            Today&apos;s goal
          </h2>
          <p className="mt-1 text-lg font-semibold leading-tight text-stone-900">
            {goal.complete
              ? "Done for today"
              : `${goal.remaining} ${goal.remaining === 1 ? "action" : "actions"} to go`}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-stone-500">
            {activity
              ? `${activity} today.`
              : "Each card review, quiz, or completed task counts as one."}
          </p>
          {goal.complete && (
            <p className="mt-0.5 text-[11px] text-stone-400">Anything else is a bonus.</p>
          )}
          <Link
            href="/flashcards"
            className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold transition-colors ${
              goal.complete
                ? "text-emerald-700 hover:text-emerald-800"
                : "text-indigo-600 hover:text-indigo-700"
            }`}
          >
            {goal.complete ? "Go further" : "Start now"}
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

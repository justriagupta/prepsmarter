import { Flame } from "lucide-react";
import type { StreakSummary } from "@/lib/streak";

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

export function StreakCard({ streak }: { streak: StreakSummary }) {
  return (
    <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 via-amber-50 to-white p-4">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-orange-600">
        <Flame className="size-4 text-orange-500" />
        Streak
      </div>
      <div className="mt-1 flex items-end gap-1.5">
        <span className="text-3xl font-semibold tabular-nums leading-none">
          {streak.current}
        </span>
        <span className="pb-0.5 text-sm text-stone-500">
          {streak.current === 1 ? "day" : "days"}
        </span>
      </div>
      <div className="mt-3 flex gap-1.5">
        {streak.week.map(({ day, active }) => {
          const date = new Date(`${day}T12:00:00`);
          return (
            <div key={day} className="flex flex-col items-center gap-1">
              <span
                className={`size-2.5 rounded-full ${
                  active ? "bg-orange-500" : "bg-stone-200"
                }`}
                title={day}
              />
              <span className="text-[10px] leading-none text-stone-400">
                {DAY_LABELS[date.getDay()]}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-stone-500">
        {streak.studiedToday
          ? "You studied today. Keep it going."
          : "Finish a task or review cards to keep it alive."}
        {streak.longest > 0 && (
          <span className="mt-1 block text-stone-400">
            Best: {streak.longest} {streak.longest === 1 ? "day" : "days"}
          </span>
        )}
      </p>
    </div>
  );
}

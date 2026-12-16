import { FlameMark } from "@/components/flame-mark";
import { streakTier, type StreakSummary, type StreakTierKey } from "@/lib/streak";

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

const TIER_STYLES: Record<
  StreakTierKey,
  {
    card: string;
    label: string;
    mark: string;
    bar: string;
    glow: string;
  }
> = {
  cold: {
    card: "border-stone-200 bg-gradient-to-br from-white via-stone-50 to-white",
    label: "text-stone-500",
    mark: "size-11 grayscale opacity-40",
    bar: "bg-stone-300",
    glow: "bg-stone-200/40",
  },
  ember: {
    card: "border-orange-200 bg-gradient-to-br from-orange-50 via-amber-50 to-white",
    label: "text-orange-600",
    mark: "size-12 drop-shadow-[0_4px_8px_rgba(249,115,22,0.25)]",
    bar: "bg-gradient-to-r from-orange-400 to-amber-400",
    glow: "bg-orange-300/30",
  },
  blaze: {
    card: "border-amber-300 bg-gradient-to-br from-amber-50 via-orange-50 to-white",
    label: "text-amber-700",
    mark: "size-14 drop-shadow-[0_6px_12px_rgba(249,115,22,0.35)]",
    bar: "bg-gradient-to-r from-orange-500 to-rose-500",
    glow: "bg-orange-400/40",
  },
  wildfire: {
    card: "border-rose-300 bg-gradient-to-br from-rose-50 via-orange-50 to-amber-50",
    label: "text-rose-600",
    mark: "size-16 drop-shadow-[0_6px_16px_rgba(244,63,94,0.4)]",
    bar: "bg-gradient-to-r from-rose-500 via-orange-500 to-amber-400",
    glow: "bg-rose-400/40",
  },
};

export function StreakCard({ streak }: { streak: StreakSummary }) {
  const tier = streakTier(streak.current);
  const styles = TIER_STYLES[tier.key];

  return (
    <section
      aria-labelledby="streak-title"
      className={`relative flex h-full flex-col overflow-hidden rounded-2xl border p-4 ${styles.card}`}
    >
      <div
        className={`pointer-events-none absolute -right-8 -top-10 size-28 rounded-full blur-2xl ${styles.glow}`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="streak-title"
            className={`flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide ${styles.label}`}
          >
            <FlameMark id="streak-title-flame" className="size-4" />
            {tier.name}
          </h2>
          <div className="mt-1 flex items-end gap-1.5">
            <span className="text-3xl font-semibold tabular-nums leading-none">
              {streak.current}
            </span>
            <span className="pb-0.5 text-sm text-stone-500">
              {streak.current === 1 ? "day" : "days"}
            </span>
          </div>
        </div>

        <span className="relative grid size-16 shrink-0 place-items-center" aria-hidden>
          <span className={`absolute size-10 rounded-full blur-xl ${styles.glow}`} />
          <FlameMark
            id={`streak-${tier.key}`}
            className={`relative ${styles.mark}`}
            animated={tier.key !== "cold"}
          />
        </span>
      </div>

      <div className="relative mt-3 flex w-full justify-between gap-1.5">
        {streak.week.map(({ day, active }, index) => {
          const date = new Date(`${day}T12:00:00`);
          const isToday = index === streak.week.length - 1;
          return (
            <div key={day} className="flex flex-col items-center gap-1" title={day}>
              <span
                className="grid size-4 place-items-center"
                data-testid={active ? `week-flame-${day}` : undefined}
              >
                {active ? (
                  <FlameMark
                    id={`week-flame-${day}`}
                    className={`size-4 ${
                      isToday
                        ? "anim-flame drop-shadow-[0_1px_3px_rgba(249,115,22,0.45)]"
                        : ""
                    }`}
                  />
                ) : (
                  <span className="size-2 rounded-full bg-stone-200" />
                )}
              </span>
              <span
                className={`text-[10px] leading-none ${
                  isToday ? "font-semibold text-stone-600" : "text-stone-400"
                }`}
              >
                {DAY_LABELS[date.getDay()]}
              </span>
            </div>
          );
        })}
      </div>

      <p className="relative mt-3 text-xs leading-relaxed text-stone-500">
        {streak.studiedToday
          ? "You studied today. Keep it going."
          : streak.current === 0
            ? "Finish a task or review cards to light your first flame."
            : "Study today to keep the flame alive."}
      </p>

      {tier.nextAt !== null ? (
        <div className="relative mt-auto pt-3">
          <div className="flex items-center justify-between gap-2 text-[10px] font-medium">
            <span className="text-stone-400">Now</span>
            <span className={styles.label}>
              {tier.daysToNext} {tier.daysToNext === 1 ? "day" : "days"} to {tier.nextName}
            </span>
          </div>
          <div
            className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-200/80"
            role="progressbar"
            aria-label={`Progress to ${tier.nextName}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(tier.progress * 100)}
          >
            <div
              className={`h-full rounded-full ${styles.bar}`}
              style={{
                width: `${tier.progress === 0 ? 0 : Math.max(6, tier.progress * 100)}%`,
              }}
            />
          </div>
        </div>
      ) : (
        <p className={`relative mt-auto pt-3 text-[11px] font-semibold ${styles.label}`}>
          Top tier. Keep it burning.
        </p>
      )}

      {streak.longest > 0 && (
        <p className="relative mt-2 text-[11px] text-stone-400">
          Best: {streak.longest} {streak.longest === 1 ? "day" : "days"}
        </p>
      )}
    </section>
  );
}

import { Flame } from "lucide-react";
import { streakTier, type StreakSummary, type StreakTierKey } from "@/lib/streak";

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

const TIER_STYLES: Record<
  StreakTierKey,
  {
    card: string;
    label: string;
    badge: string;
    icon: string;
    iconSize: string;
    bar: string;
    glow: string;
  }
> = {
  cold: {
    card: "border-line bg-gradient-to-br from-white via-stone-50 to-white",
    label: "text-stone-500",
    badge: "bg-stone-100",
    icon: "text-stone-300",
    iconSize: "size-6",
    bar: "bg-stone-300",
    glow: "bg-stone-200/40",
  },
  ember: {
    card: "border-terracotta/25 bg-gradient-to-br from-peach-soft via-white to-white",
    label: "text-terracotta",
    badge: "bg-peach-tint",
    icon: "text-terracotta",
    iconSize: "size-6",
    bar: "bg-gradient-to-r from-terracotta to-amber",
    glow: "bg-terracotta/20",
  },
  blaze: {
    card: "border-amber/30 bg-gradient-to-br from-butter-soft via-white to-peach-soft",
    label: "text-amber",
    badge: "bg-blush/25",
    icon: "fill-terracotta/30 text-amber",
    iconSize: "size-7",
    bar: "bg-gradient-to-r from-amber to-terracotta",
    glow: "bg-amber/20",
  },
  wildfire: {
    card: "border-danger/25 bg-gradient-to-br from-danger-soft via-butter-soft to-white",
    label: "text-danger",
    badge: "bg-danger-soft",
    icon: "fill-danger/25 text-danger",
    iconSize: "size-8",
    bar: "bg-gradient-to-r from-danger via-terracotta to-amber",
    glow: "bg-danger/20",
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
            <Flame className="size-4" />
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

        <span
          className={`grid size-12 shrink-0 place-items-center rounded-2xl ${styles.badge}`}
          aria-hidden
        >
          <Flame
            className={`${styles.iconSize} ${styles.icon} ${
              tier.key === "cold" ? "" : "anim-flame"
            }`}
            style={{
              animationDuration: tier.key === "wildfire" ? "1.8s" : "2.8s",
            }}
          />
        </span>
      </div>

      <div className="relative mt-3 flex gap-1.5">
        {streak.week.map(({ day, active }, index) => {
          const date = new Date(`${day}T12:00:00`);
          const isToday = index === streak.week.length - 1;
          return (
            <div key={day} className="flex flex-col items-center gap-1">
              <span
                className={`size-2.5 rounded-full ${
                  active
                    ? tier.key === "wildfire"
                      ? "bg-danger"
                      : tier.key === "blaze"
                        ? "bg-amber"
                        : "bg-terracotta"
                    : "bg-stone-200"
                } ${isToday ? "ring-2 ring-stone-400/50 ring-offset-1" : ""}`}
                title={day}
              />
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

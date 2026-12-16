import { differenceInCalendarDays, format, isToday, isTomorrow, isYesterday } from "date-fns";

/** YYYY-MM-DD in the machine's local timezone, or in `timeZone` when given. */
export function dayKey(date: Date = new Date(), timeZone?: string): string {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(date);
      const value = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((part) => part.type === type)?.value;
      const y = value("year");
      const m = value("month");
      const d = value("day");
      if (y && m && d) return `${y}-${m}-${d}`;
    } catch {
      // An invalid timezone should never break a page; use the server's.
    }
  }

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(key: string, amount: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + amount);
  return dayKey(date);
}

export function lastNDays(n: number, today: string = dayKey()): string[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)));
}

/** Small label for a due date: Today, Tomorrow, Mon Jan 5, etc. */
export function dueLabel(due: Date | null): string {
  if (!due) return "No due date";
  if (isToday(due)) return "Today";
  if (isTomorrow(due)) return "Tomorrow";
  if (isYesterday(due)) return "Yesterday";
  return format(due, "EEE, MMM d");
}

export type DueBucket = "overdue" | "today" | "soon" | "later" | "none";

export function dueBucket(due: Date | null): DueBucket {
  if (!due) return "none";
  const diff = differenceInCalendarDays(due, new Date());
  if (diff < 0) return "overdue";
  if (diff === 0) return "today";
  if (diff <= 2) return "soon";
  return "later";
}

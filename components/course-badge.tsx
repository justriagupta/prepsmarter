export const COURSE_COLORS = {
  indigo: {
    dot: "bg-indigo-500",
    chip: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  violet: {
    dot: "bg-violet-500",
    chip: "bg-violet-50 text-violet-700 border-violet-200",
  },
  sky: { dot: "bg-sky-500", chip: "bg-sky-50 text-sky-700 border-sky-200" },
  emerald: {
    dot: "bg-emerald-500",
    chip: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  amber: {
    dot: "bg-amber-500",
    chip: "bg-amber-50 text-amber-700 border-amber-200",
  },
  rose: { dot: "bg-rose-500", chip: "bg-rose-50 text-rose-700 border-rose-200" },
} as const;

export type CourseColor = keyof typeof COURSE_COLORS;

export function courseColor(color: string) {
  return COURSE_COLORS[(color as CourseColor) in COURSE_COLORS ? (color as CourseColor) : "indigo"];
}

export function CourseBadge({ name, color }: { name: string; color: string }) {
  const c = courseColor(color);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium ${c.chip}`}
    >
      <span className={`size-1.5 rounded-full ${c.dot}`} />
      {name}
    </span>
  );
}

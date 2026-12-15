import { courseColor } from "@/lib/colors";

export * from "@/lib/colors";

export function CourseBadge({ name, color }: { name: string; color: string }) {
  const c = courseColor(color);
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium ${c.chip}`}
    >
      <span className={`size-1.5 shrink-0 rounded-full ${c.dot}`} />
      <span className="truncate">{name}</span>
    </span>
  );
}

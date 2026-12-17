import { Check, ExternalLink, Trash2 } from "lucide-react";
import { deleteAssignment, toggleAssignment } from "@/app/actions";
import { CourseBadge } from "@/components/course-badge";
import type { Assignment, Course } from "@/lib/db/schema";
import { dueBucket, dueLabel } from "@/lib/date";

const BADGE_STYLES = {
  overdue: "bg-danger-soft text-danger border-danger/25",
  today: "bg-peach-soft text-peach-deep border-peach/50",
  soon: "bg-bluebird/10 text-bluebird border-bluebird/25",
  later: "bg-cloud/30 text-navy border-periwinkle/25",
  none: "bg-stone-50 text-stone-500 border-stone-300",
} as const;

function DueBadge({ dueAt }: { dueAt: Date | null }) {
  const bucket = dueBucket(dueAt);
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium ${BADGE_STYLES[bucket]}`}
    >
      {dueLabel(dueAt)}
    </span>
  );
}

export function AssignmentList({
  items,
  courses,
  empty = "Nothing here.",
  showDelete = true,
}: {
  items: Assignment[];
  courses: Course[];
  empty?: string;
  showDelete?: boolean;
}) {
  if (items.length === 0) {
    return <p className="px-1 py-6 text-sm text-stone-400">{empty}</p>;
  }

  const coursesById = new Map(courses.map((course) => [course.id, course]));

  return (
    <ul className="divide-y divide-stone-100">
      {items.map((assignment) => {
        const course = assignment.courseId ? coursesById.get(assignment.courseId) : null;
        const done = assignment.completedAt !== null;

        return (
          <li key={assignment.id} className="group flex items-center gap-3 py-2.5">
            <form action={toggleAssignment} className="flex">
              <input type="hidden" name="id" value={assignment.id} />
              <button
                type="submit"
                aria-label={done ? "Mark as not done" : "Mark as done"}
                className={`grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors ${
                  done
                    ? "border-bluebird bg-bluebird text-white"
                    : "border-stone-300 text-transparent hover:border-bluebird"
                }`}
              >
                <Check className="size-3" strokeWidth={3} />
              </button>
            </form>

            <div className="min-w-0 flex-1">
              <p
                className={`truncate text-sm ${
                  done ? "text-stone-400 line-through" : "font-medium text-stone-800"
                }`}
              >
                {assignment.canvasUrl ? (
                  <a
                    href={assignment.canvasUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="Open in Canvas"
                    className="inline-flex max-w-full items-center gap-1 align-bottom hover:text-bluebird hover:underline"
                  >
                    <span className="truncate">{assignment.title}</span>
                    <ExternalLink className="size-3 shrink-0 text-stone-300" />
                  </a>
                ) : (
                  assignment.title
                )}
              </p>
              {course && (
                <div className="mt-1">
                  <CourseBadge name={course.name} color={course.color} />
                </div>
              )}
            </div>

            <DueBadge dueAt={assignment.dueAt} />

            {showDelete && (
              <form action={deleteAssignment} className="shrink-0">
                <input type="hidden" name="id" value={assignment.id} />
                <button
                  type="submit"
                  aria-label="Delete assignment"
                  className="rounded-md p-1.5 text-stone-300 transition-opacity hover:bg-danger-soft hover:text-danger sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );
}

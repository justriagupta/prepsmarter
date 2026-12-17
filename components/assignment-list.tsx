import { Check, ExternalLink, MessageSquareText, Trash2 } from "lucide-react";
import { deleteAssignment, toggleAssignment } from "@/app/actions";
import { CourseBadge } from "@/components/course-badge";
import { formatAssignmentGrade } from "@/lib/canvas-shared";
import type { Assignment, Course } from "@/lib/db/schema";
import { dueBucket, dueLabel } from "@/lib/date";

const BADGE_STYLES = {
  overdue: "bg-rose-50 text-rose-700 border-rose-200",
  today: "bg-amber-50 text-amber-700 border-amber-200",
  soon: "bg-sky-50 text-sky-700 border-sky-200",
  later: "bg-stone-50 text-stone-600 border-stone-200",
  none: "bg-stone-50 text-stone-400 border-stone-200",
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

function commentDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function detailsLabel(hasDescription: boolean, commentCount: number): string {
  if (hasDescription && commentCount > 0) {
    return `Description + ${commentCount} comment${commentCount === 1 ? "" : "s"}`;
  }
  if (hasDescription) return "Description";
  return `${commentCount} comment${commentCount === 1 ? "" : "s"}`;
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
        const gradeLabel = formatAssignmentGrade({
          score: assignment.score,
          pointsPossible: assignment.pointsPossible,
          grade: assignment.grade,
        });
        const comments = assignment.submissionComments ?? [];
        const hasDescription = Boolean(assignment.description);
        const hasDetails = hasDescription || comments.length > 0;

        return (
          <li key={assignment.id} className="group py-2.5">
            <div className="flex items-center gap-3">
              <form action={toggleAssignment} className="flex">
                <input type="hidden" name="id" value={assignment.id} />
                <button
                  type="submit"
                  aria-label={done ? "Mark as not done" : "Mark as done"}
                  className={`grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors ${
                    done
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-stone-300 text-transparent hover:border-indigo-500"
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
                      className="inline-flex max-w-full items-center gap-1 align-bottom hover:text-indigo-600 hover:underline"
                    >
                      <span className="truncate">{assignment.title}</span>
                      <ExternalLink className="size-3 shrink-0 text-stone-300" />
                    </a>
                  ) : (
                    assignment.title
                  )}
                </p>
                {(course || gradeLabel) && (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {course && <CourseBadge name={course.name} color={course.color} />}
                    {gradeLabel && (
                      <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                        {gradeLabel}
                      </span>
                    )}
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
                    className="rounded-md p-1.5 text-stone-300 transition-opacity hover:bg-rose-50 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </form>
              )}
            </div>

            {hasDetails && (
              <details className="ml-8 mt-1.5">
                <summary className="flex w-fit cursor-pointer list-none items-center gap-1 text-xs font-medium text-stone-400 hover:text-stone-700 [&::-webkit-details-marker]:hidden">
                  <MessageSquareText className="size-3" />
                  {detailsLabel(hasDescription, comments.length)}
                </summary>
                <div className="mt-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs text-stone-600">
                  {hasDescription && (
                    <p className="whitespace-pre-line leading-relaxed">
                      {assignment.description}
                    </p>
                  )}
                  {hasDescription && comments.length > 0 && (
                    <hr className="my-2.5 border-stone-200" />
                  )}
                  {comments.length > 0 && (
                    <ul className="space-y-2">
                      {comments.map((comment, index) => {
                        const when = commentDate(comment.createdAt);
                        return (
                          <li key={comment.id ?? index}>
                            <p className="font-semibold text-stone-700">
                              {comment.author ?? "Canvas comment"}
                              {when && (
                                <span className="ml-1.5 font-normal text-stone-400">
                                  {when}
                                </span>
                              )}
                            </p>
                            <p className="mt-0.5 whitespace-pre-line leading-relaxed">
                              {comment.body}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </details>
            )}
          </li>
        );
      })}
    </ul>
  );
}

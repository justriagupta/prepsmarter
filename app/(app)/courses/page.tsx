import Link from "next/link";
import { and, count, eq, isNull } from "drizzle-orm";
import { ArrowRight, GraduationCap, Link2 } from "lucide-react";
import { CourseForm } from "@/components/course-form";
import { formatCourseGrade } from "@/lib/canvas-shared";
import { courseColor } from "@/lib/colors";
import { db } from "@/lib/db";
import { assignments, courses, decks } from "@/lib/db/schema";
import { buttonStyles } from "@/lib/ui";
import { requireUser } from "@/lib/session";

export default async function CoursesPage() {
  const user = await requireUser();

  const [courseRows, assignmentCounts, deckCounts] = await Promise.all([
    db.select().from(courses).where(eq(courses.userId, user.id)).orderBy(courses.name),
    db
      .select({ courseId: assignments.courseId, total: count() })
      .from(assignments)
      .where(and(eq(assignments.userId, user.id), isNull(assignments.completedAt)))
      .groupBy(assignments.courseId),
    db
      .select({ courseId: decks.courseId, total: count() })
      .from(decks)
      .where(eq(decks.userId, user.id))
      .groupBy(decks.courseId),
  ]);

  const openByCourse = new Map(assignmentCounts.map((row) => [row.courseId, Number(row.total)]));
  const decksByCourse = new Map(deckCounts.map((row) => [row.courseId, Number(row.total)]));

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Courses</h1>
        <p className="mt-1 text-sm text-stone-600">
          Group assignments and decks by class so everything stays findable.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          {courseRows.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-indigo-100 to-fuchsia-100 text-indigo-600">
                <GraduationCap className="size-6" />
              </span>
              <p className="mt-3 text-sm font-medium">No courses yet</p>
              <p className="mt-1 text-sm text-stone-500">
                Add your classes to keep assignments and decks organized.
              </p>
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {courseRows.map((course) => {
                const c = courseColor(course.color);
                const open = openByCourse.get(course.id) ?? 0;
                const decksCount = decksByCourse.get(course.id) ?? 0;
                const gradeLabel = formatCourseGrade(course.grade, course.gradeScore);

                return (
                  <li key={course.id}>
                    <Link
                      href={`/courses/${course.id}`}
                      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-stone-200/60 ${c.cardHover}`}
                    >
                      <span className={`absolute inset-x-0 top-0 h-1 ${c.bar}`} aria-hidden />

                      <div className="flex items-center gap-2">
                        <span className={`size-2.5 shrink-0 rounded-full ${c.dot}`} />
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate text-sm font-semibold">{course.name}</span>
                          {course.canvasCourseId && (
                            <Link2
                              className="size-3 shrink-0 text-stone-400"
                              aria-label="Imported from Canvas"
                            />
                          )}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-stone-500">
                        {open} open assignment{open === 1 ? "" : "s"} · {decksCount} deck
                        {decksCount === 1 ? "" : "s"}
                        {gradeLabel && (
                          <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                            Grade {gradeLabel}
                          </span>
                        )}
                      </p>

                      <span
                        className={`mt-3 inline-flex w-fit items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${c.chip}`}
                      >
                        Open course
                        <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <section className="h-fit min-w-0 rounded-2xl border border-stone-200 bg-white p-4">
          <h2 className="text-sm font-semibold">Add a course</h2>
          <p className="mt-0.5 text-xs text-stone-500">
            Pick any of the 13 colors so you can spot it at a glance.
          </p>
          <div className="mt-3">
            <CourseForm />
          </div>
          <Link
            href="/assignments"
            className={buttonStyles({ variant: "ghost", size: "sm", className: "mt-2 w-full" })}
          >
            Go to assignments
          </Link>
        </section>
      </div>
    </div>
  );
}

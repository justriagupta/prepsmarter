import Link from "next/link";
import { and, count, eq, isNull } from "drizzle-orm";
import { ArrowRight, GraduationCap } from "lucide-react";
import { CourseForm } from "@/components/course-form";
import { courseColor } from "@/components/course-badge";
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

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {courseRows.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center">
              <GraduationCap className="mx-auto size-8 text-stone-300" />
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

                return (
                  <li key={course.id}>
                    <Link
                      href={`/courses/${course.id}`}
                      className="group flex h-full flex-col rounded-2xl border border-stone-200 bg-white p-4 transition-colors hover:border-stone-300 hover:bg-stone-50/50"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`size-2.5 rounded-full ${c.dot}`} />
                        <span className="truncate text-sm font-semibold">{course.name}</span>
                      </div>
                      <p className="mt-2 text-xs text-stone-500">
                        {open} open assignment{open === 1 ? "" : "s"} · {decksCount} deck
                        {decksCount === 1 ? "" : "s"}
                      </p>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 opacity-0 transition-opacity group-hover:opacity-100">
                        Open course
                        <ArrowRight className="size-3" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <section className="h-fit rounded-2xl border border-stone-200 bg-white p-4">
          <h2 className="text-sm font-semibold">Add a course</h2>
          <p className="mt-0.5 text-xs text-stone-500">
            Pick a color so you can spot it at a glance.
          </p>
          <div className="mt-3">
            <CourseForm />
          </div>
          <Link href="/assignments" className={buttonStyles({ variant: "ghost", size: "sm", className: "mt-2 w-full" })}>
            Go to assignments
          </Link>
        </section>
      </div>
    </div>
  );
}

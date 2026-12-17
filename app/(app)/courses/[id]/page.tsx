import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, count, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { ArrowLeft, Trash2 } from "lucide-react";
import { deleteCourse } from "@/app/actions";
import { AssignmentForm } from "@/components/assignment-form";
import { AssignmentList } from "@/components/assignment-list";
import { DeckCard } from "@/components/deck-card";
import { DeckForm } from "@/components/deck-form";
import { formatCourseGrade } from "@/lib/canvas-shared";
import { courseColor } from "@/lib/colors";
import { db } from "@/lib/db";
import { assignments, cards, courses, decks } from "@/lib/db/schema";
import { requireUser } from "@/lib/session";

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();

  const [course] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, id), eq(courses.userId, user.id)))
    .limit(1);

  if (!course) notFound();

  const [openAssignments, recentCompleted, completedCountRow, deckRows, courseRows] =
    await Promise.all([
      db
        .select()
        .from(assignments)
        .where(
          and(
            eq(assignments.courseId, course.id),
            eq(assignments.userId, user.id),
            isNull(assignments.completedAt),
          ),
        )
        .orderBy(asc(assignments.dueAt)),
      db
        .select()
        .from(assignments)
        .where(
          and(
            eq(assignments.courseId, course.id),
            eq(assignments.userId, user.id),
            isNotNull(assignments.completedAt),
          ),
        )
        .orderBy(desc(assignments.completedAt))
        .limit(5),
      db
        .select({ value: count() })
        .from(assignments)
        .where(
          and(
            eq(assignments.courseId, course.id),
            eq(assignments.userId, user.id),
            isNotNull(assignments.completedAt),
          ),
        ),
      db
        .select({ deck: decks, cardCount: count(cards.id) })
        .from(decks)
        .leftJoin(cards, eq(cards.deckId, decks.id))
        .where(and(eq(decks.courseId, course.id), eq(decks.userId, user.id)))
        .groupBy(decks.id)
        .orderBy(asc(decks.createdAt)),
      db.select().from(courses).where(eq(courses.userId, user.id)),
    ]);

  const open = openAssignments;
  const completedCount = Number(completedCountRow[0]?.value ?? 0);
  const c = courseColor(course.color);
  const gradeLabel = formatCourseGrade(course.grade, course.gradeScore);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/courses"
          className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-800"
        >
          <ArrowLeft className="size-3.5" />
          All courses
        </Link>
        <div className={`relative mt-2 overflow-hidden rounded-2xl border p-5 ${c.banner}`}>
          <span className={`absolute inset-x-0 top-0 h-1 ${c.bar}`} aria-hidden />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className={`size-3.5 rounded-full ${c.dot}`} />
              <h1 className="text-2xl font-semibold tracking-tight">{course.name}</h1>
            </div>
            <form action={deleteCourse}>
              <input type="hidden" name="id" value={course.id} />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="size-3.5" />
                Delete course
              </button>
            </form>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-stone-600">
            <span>
              {open.length} open · {completedCount} completed · {deckRows.length} deck
              {deckRows.length === 1 ? "" : "s"}
            </span>
            {gradeLabel && (
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                Canvas grade {gradeLabel}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="text-sm font-semibold">Assignments</h2>
          <div className="mt-3">
            <AssignmentForm courses={courseRows} defaultCourseId={course.id} />
          </div>
          <div className="mt-2">
            <AssignmentList
              items={open}
              courses={courseRows}
              empty="No open assignments for this course."
            />
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="text-sm font-semibold">Decks</h2>
          <div className="mt-3">
            <DeckForm courses={courseRows} defaultCourseId={course.id} />
          </div>
          {deckRows.length > 0 ? (
            <div className="mt-3 grid gap-3">
              {deckRows.map(({ deck, cardCount }) => (
                <DeckCard
                  key={deck.id}
                  deck={deck}
                  cardCount={Number(cardCount)}
                  course={course}
                />
              ))}
            </div>
          ) : (
            <p className="px-1 py-6 text-sm text-stone-400">
              No decks yet. Make one for this class.
            </p>
          )}
        </section>
      </div>

      {completedCount > 0 && (
        <section className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-stone-500">Recently completed</h2>
            <span className="text-xs text-stone-400">
              Latest {recentCompleted.length} of {completedCount}
            </span>
          </div>
          <div className="mt-1.5 opacity-80">
            <AssignmentList items={recentCompleted} courses={courseRows} showDelete={false} />
          </div>
          {completedCount > recentCompleted.length && (
            <p className="mt-2 text-xs text-stone-400">
              Older completed work is kept by the course, not shown here.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

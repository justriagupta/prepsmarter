import { asc, eq, sql } from "drizzle-orm";
import { AssignmentForm } from "@/components/assignment-form";
import { AssignmentList } from "@/components/assignment-list";
import { db } from "@/lib/db";
import { assignments, courses } from "@/lib/db/schema";
import { dueBucket } from "@/lib/date";
import { requireUser } from "@/lib/session";

const SECTIONS = [
  { key: "overdue", title: "Overdue", accent: "bg-rose-500" },
  { key: "today", title: "Due today", accent: "bg-amber-500" },
  { key: "soon", title: "Next few days", accent: "bg-sky-500" },
  { key: "later", title: "Later", accent: "bg-indigo-500" },
  { key: "none", title: "No due date", accent: "bg-stone-400" },
] as const;

export default async function AssignmentsPage() {
  const user = await requireUser();

  const [open, completed, courseRows] = await Promise.all([
    db
      .select()
      .from(assignments)
      .where(sql`${assignments.userId} = ${user.id} and ${assignments.completedAt} is null`)
      .orderBy(sql`${assignments.dueAt} is null`, asc(assignments.dueAt)),
    db
      .select()
      .from(assignments)
      .where(sql`${assignments.userId} = ${user.id} and ${assignments.completedAt} is not null`)
      .orderBy(sql`${assignments.completedAt} desc`)
      .limit(8),
    db.select().from(courses).where(eq(courses.userId, user.id)).orderBy(asc(courses.name)),
  ]);

  const grouped = new Map<string, typeof open>();
  for (const assignment of open) {
    const key = dueBucket(assignment.dueAt);
    grouped.set(key, [...(grouped.get(key) ?? []), assignment]);
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Assignments</h1>
          <p className="mt-1 text-sm text-stone-600">
            {open.length} open · {completed.length > 0 ? `${completed.length} recently completed` : "none completed yet"}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
          {SECTIONS.filter((section) => (grouped.get(section.key)?.length ?? 0) > 0).map(
            (section) => (
              <section key={section.key} className="rounded-2xl border border-stone-200 bg-white p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <span className={`size-2 rounded-full ${section.accent}`} />
                  {section.title}
                  <span className="text-xs font-normal text-stone-400">
                    {grouped.get(section.key)?.length}
                  </span>
                </h2>
                <div className="mt-1.5">
                  <AssignmentList
                    items={grouped.get(section.key) ?? []}
                    courses={courseRows}
                  />
                </div>
              </section>
            ),
          )}

          {open.length === 0 && (
            <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center">
              <p className="text-sm font-medium">All clear.</p>
              <p className="mt-1 text-sm text-stone-500">
                Add an assignment on the right to get started.
              </p>
            </div>
          )}

          {completed.length > 0 && (
            <section className="rounded-2xl border border-stone-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-stone-500">Recently completed</h2>
              <div className="mt-1.5 opacity-80">
                <AssignmentList
                  items={completed}
                  courses={courseRows}
                  showDelete={false}
                />
              </div>
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <section className="rounded-2xl border border-stone-200 bg-white p-4">
            <h2 className="text-sm font-semibold">Add an assignment</h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Due date is optional, course is optional.
            </p>
            <div className="mt-3">
              <AssignmentForm courses={courseRows} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { asc, eq, sql } from "drizzle-orm";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  ListChecks,
} from "lucide-react";
import { AssignmentForm } from "@/components/assignment-form";
import { AssignmentList } from "@/components/assignment-list";
import { StreakCard } from "@/components/streak-card";
import { db } from "@/lib/db";
import { assignments, courses, studyDays } from "@/lib/db/schema";
import { format } from "date-fns";
import { dueBucket } from "@/lib/date";
import { requireUser } from "@/lib/session";
import { summarizeStreak } from "@/lib/streak";
import { buttonStyles } from "@/lib/ui";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

export default async function DashboardPage() {
  const user = await requireUser();

  const [open, doneCount, courseRows, dayRows] = await Promise.all([
    db
      .select()
      .from(assignments)
      .where(sql`${assignments.userId} = ${user.id} and ${assignments.completedAt} is null`)
      .orderBy(sql`${assignments.dueAt} is null`, asc(assignments.dueAt)),
    db
      .select({ value: sql<number>`count(*)` })
      .from(assignments)
      .where(sql`${assignments.userId} = ${user.id} and ${assignments.completedAt} is not null`),
    db.select().from(courses).where(eq(courses.userId, user.id)).orderBy(asc(courses.name)),
    db.select({ day: studyDays.day }).from(studyDays).where(eq(studyDays.userId, user.id)),
  ]);

  const streak = summarizeStreak(dayRows.map((row) => row.day));

  const buckets = { overdue: 0, today: 0, soon: 0, later: 0, none: 0 };
  for (const assignment of open) {
    buckets[dueBucket(assignment.dueAt)]++;
  }

  const needsAttention = open.filter((assignment) =>
    ["overdue", "today"].includes(dueBucket(assignment.dueAt)),
  );
  const upcoming = open
    .filter((assignment) => !needsAttention.includes(assignment))
    .slice(0, 5);

  const totalDone = Number(doneCount[0]?.value ?? 0);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm text-stone-500">{format(new Date(), "EEEE, MMMM d")}</p>
        <h1 className="mt-0.5 text-2xl font-semibold tracking-tight">
          {greeting()}, {firstName(user.name)}
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          {needsAttention.length > 0
            ? `${needsAttention.length} thing${needsAttention.length === 1 ? "" : "s"} needs your attention today.`
            : open.length > 0
              ? "Nothing due today. A good moment to review some cards."
              : "No open assignments. Add one, or review a deck to keep the streak going."}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <CalendarClock className="size-4 text-indigo-600" />
                Needs attention
              </h2>
              <Link href="/assignments" className={buttonStyles({ variant: "ghost", size: "sm" })}>
                All assignments
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <div className="mt-2">
              <AssignmentList
                items={needsAttention}
                courses={courseRows}
                empty="Nothing overdue or due today. Nice."
              />
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <ListChecks className="size-4 text-stone-500" />
              Coming up
            </h2>
            <div className="mt-2">
              <AssignmentList
                items={upcoming}
                courses={courseRows}
                empty="No upcoming assignments yet."
              />
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <BookOpenCheck className="size-4 text-emerald-600" />
              Quick add
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Capture it before you forget it.
            </p>
            <div className="mt-3">
              <AssignmentForm courses={courseRows} />
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <StreakCard streak={streak} />

          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
              This semester
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <dt className="text-xs text-stone-500">Open</dt>
                <dd className="text-xl font-semibold tabular-nums">{open.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Completed</dt>
                <dd className="text-xl font-semibold tabular-nums">{totalDone}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Overdue</dt>
                <dd
                  className={`text-xl font-semibold tabular-nums ${
                    buckets.overdue > 0 ? "text-rose-600" : ""
                  }`}
                >
                  {buckets.overdue}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Courses</dt>
                <dd className="text-xl font-semibold tabular-nums">{courseRows.length}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
            <p className="text-sm font-medium text-indigo-900">Remember more</p>
            <p className="mt-1 text-xs leading-relaxed text-indigo-800/80">
              Reviewing cards for a few minutes is enough to keep your streak and push
              old material back into memory.
            </p>
            <Link
              href="/flashcards"
              className={buttonStyles({ variant: "primary", size: "sm", className: "mt-3" })}
            >
              Open flashcards
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

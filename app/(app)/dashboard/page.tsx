import Link from "next/link";
import { and, asc, eq, sql } from "drizzle-orm";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  Flame,
  ListChecks,
} from "lucide-react";
import { AssignmentForm } from "@/components/assignment-form";
import { AssignmentList } from "@/components/assignment-list";
import { DailyChallengeCard } from "@/components/daily-challenge-card";
import { DailyGoalCard } from "@/components/daily-goal-card";
import { StreakCard } from "@/components/streak-card";
import { getDailyChallengeOverview } from "@/lib/daily-challenge";
import { db } from "@/lib/db";
import { assignments, cardReviews, courses, quizAttempts, studyDays } from "@/lib/db/schema";
import { dayKey, dueBucket } from "@/lib/date";
import { summarizeGoal } from "@/lib/goal";
import { requireUser } from "@/lib/session";
import { summarizeStreak } from "@/lib/streak";
import { requestTimeZone } from "@/lib/timezone";
import { buttonStyles } from "@/lib/ui";

function greeting(timeZone: string) {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone,
    }).format(new Date()),
  );
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

export default async function DashboardPage() {
  const user = await requireUser();
  const timeZone = await requestTimeZone();

  // Match the day boundary used when study days are recorded, so the goal and
  // the streak always agree about what "today" means.
  const today = dayKey(new Date(), timeZone);
  const dateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone,
  }).format(new Date());

  const [
    open,
    doneCount,
    courseRows,
    dayRows,
    reviewsToday,
    quizzesToday,
    doneToday,
    dailyChallenge,
  ] = await Promise.all([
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
    db
      .select({ value: sql<number>`count(*)` })
      .from(cardReviews)
      .where(
        and(
          eq(cardReviews.userId, user.id),
          sql`(${cardReviews.reviewedAt} AT TIME ZONE ${timeZone})::date = ${today}::date`,
        ),
      ),
    db
      .select({ value: sql<number>`count(*)` })
      .from(quizAttempts)
      .where(
        and(
          eq(quizAttempts.userId, user.id),
          sql`(${quizAttempts.createdAt} AT TIME ZONE ${timeZone})::date = ${today}::date`,
        ),
      ),
    db
      .select({ value: sql<number>`count(*)` })
      .from(assignments)
      .where(
        and(
          eq(assignments.userId, user.id),
          sql`(${assignments.completedAt} AT TIME ZONE ${timeZone})::date = ${today}::date`,
        ),
      ),
    getDailyChallengeOverview(user.id, timeZone),
  ]);

  const streak = summarizeStreak(
    dayRows.map((row) => row.day),
    today,
  );
  const reviews = Number(reviewsToday[0]?.value ?? 0);
  const quizzes = Number(quizzesToday[0]?.value ?? 0);
  const tasks = Number(doneToday[0]?.value ?? 0);
  const goal = summarizeGoal(reviews + quizzes + tasks);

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
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-xl shadow-indigo-600/20 sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-16 size-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-28 left-8 size-60 rounded-full bg-fuchsia-400/20 blur-3xl" />
        <p className="text-sm text-indigo-100">{dateLabel}</p>
        <h1 className="mt-0.5 text-2xl font-semibold tracking-tight sm:text-3xl">
          {greeting(timeZone)}, {firstName(user.name)}
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-indigo-100">
          {needsAttention.length > 0
            ? `${needsAttention.length} thing${needsAttention.length === 1 ? "" : "s"} needs your attention today.`
            : goal.complete
              ? "Daily goal complete. Anything else is a bonus."
              : open.length > 0
                ? "Nothing due today. A good moment to review some cards."
                : "No open assignments. Add one, or review a deck to keep the streak going."}
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur">
            <Flame className="size-3.5 text-amber-300" />
            {streak.current} day streak
          </span>
          <span className="rounded-full bg-white/15 px-3 py-1 backdrop-blur">
            {open.length} open
          </span>
          {buckets.overdue > 0 && (
            <span className="rounded-full bg-rose-500/30 px-3 py-1 backdrop-blur">
              {buckets.overdue} overdue
            </span>
          )}
        </div>
      </section>

      <DailyChallengeCard overview={dailyChallenge} />

      <div className="grid gap-4 sm:grid-cols-2">
        <DailyGoalCard goal={goal} breakdown={{ reviews, quizzes, tasks }} />
        <StreakCard streak={streak} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 whitespace-nowrap text-sm font-semibold">
                <span className="grid size-7 place-items-center rounded-lg bg-sky-50 text-sky-600">
                  <CalendarClock className="size-4" />
                </span>
                Needs attention
              </h2>
              <Link
                href="/assignments"
                className={`${buttonStyles({ variant: "ghost", size: "sm" })} shrink-0 whitespace-nowrap`}
              >
                <span className="sm:hidden">View all</span>
                <span className="hidden sm:inline">All assignments</span>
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
              <span className="grid size-7 place-items-center rounded-lg bg-amber-50 text-amber-600">
                <ListChecks className="size-4" />
              </span>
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
              <span className="grid size-7 place-items-center rounded-lg bg-violet-50 text-violet-600">
                <BookOpenCheck className="size-4" />
              </span>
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

        <div className="flex min-w-0 flex-col gap-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
              This semester
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-sky-50 p-2.5">
                <dt className="text-[11px] font-medium text-sky-700/70">Open</dt>
                <dd className="text-lg font-semibold tabular-nums text-sky-700">{open.length}</dd>
              </div>
              <div className="rounded-xl bg-emerald-50 p-2.5">
                <dt className="text-[11px] font-medium text-emerald-700/70">Completed</dt>
                <dd className="text-lg font-semibold tabular-nums text-emerald-700">{totalDone}</dd>
              </div>
              <div className="rounded-xl bg-rose-50 p-2.5">
                <dt className="text-[11px] font-medium text-rose-700/70">Overdue</dt>
                <dd className="text-lg font-semibold tabular-nums text-rose-700">{buckets.overdue}</dd>
              </div>
              <div className="rounded-xl bg-violet-50 p-2.5">
                <dt className="text-[11px] font-medium text-violet-700/70">Courses</dt>
                <dd className="text-lg font-semibold tabular-nums text-violet-700">{courseRows.length}</dd>
              </div>
            </dl>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 p-4 text-white shadow-lg shadow-indigo-600/20">
            <div className="pointer-events-none absolute -right-6 -top-10 size-28 rounded-full bg-white/10 blur-xl" />
            <p className="text-sm font-semibold">Remember more</p>
            <p className="mt-1 text-xs leading-relaxed text-indigo-100">
              Reviewing cards for a few minutes is enough to keep your streak and push
              old material back into memory.
            </p>
            <Link
              href="/flashcards"
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-50"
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

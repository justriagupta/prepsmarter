import { and, count, eq, isNotNull } from "drizzle-orm";
import { format } from "date-fns";
import { Lock, RefreshCw, Sparkles } from "lucide-react";
import { CanvasSettings } from "@/components/canvas-settings";
import { SoundToggle } from "@/components/sound-toggle";
import { db } from "@/lib/db";
import { assignments, canvasAccounts, courses } from "@/lib/db/schema";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();

  const [[account], [courseCount], [assignmentCount]] = await Promise.all([
    db
      .select({
        baseUrl: canvasAccounts.baseUrl,
        lastImportedAt: canvasAccounts.lastImportedAt,
        tokenExpiresAt: canvasAccounts.tokenExpiresAt,
        upcomingDays: canvasAccounts.upcomingDays,
        includeCompleted: canvasAccounts.includeCompleted,
        includeNoDueDate: canvasAccounts.includeNoDueDate,
      })
      .from(canvasAccounts)
      .where(eq(canvasAccounts.userId, user.id))
      .limit(1),
    db
      .select({ value: count() })
      .from(courses)
      .where(and(eq(courses.userId, user.id), isNotNull(courses.canvasCourseId))),
    db
      .select({ value: count() })
      .from(assignments)
      .where(and(eq(assignments.userId, user.id), isNotNull(assignments.canvasAssignmentId))),
  ]);

  const lastImportedLabel = account?.lastImportedAt
    ? format(account.lastImportedAt, "MMM d, yyyy 'at' h:mm a")
    : null;
  const tokenExpiresLabel = account?.tokenExpiresAt
    ? format(account.tokenExpiresAt, "MMM d, yyyy")
    : null;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-stone-600">
          Connect the tools you already use. Your study data stays yours.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <CanvasSettings
            connected={Boolean(account)}
            baseUrl={account?.baseUrl ?? null}
            lastImportedLabel={lastImportedLabel}
            tokenExpiresLabel={tokenExpiresLabel}
            filters={{
              upcomingDays: account?.upcomingDays ?? 30,
              includeCompleted: account?.includeCompleted ?? false,
              includeNoDueDate: account?.includeNoDueDate ?? false,
            }}
            courseCount={Number(courseCount?.value ?? 0)}
            assignmentCount={Number(assignmentCount?.value ?? 0)}
          />
        </div>

        <div className="flex h-fit min-w-0 flex-col gap-4">
          <SoundToggle />

          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="size-4 text-indigo-500" />
              What gets imported
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-stone-600">
              <li>Active Canvas courses become courses here, with your current grade.</li>
              <li>
                Published assignments arrive with due dates, descriptions, points, and grades.
              </li>
              <li>Teacher comments on submissions are kept with the assignment.</li>
              <li>Completed and old work stays in Canvas unless you ask for it.</li>
            </ul>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <RefreshCw className="size-4 text-emerald-500" />
              One-way sync
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              Import as often as you like. Canvas items are matched by ID, so a second
              import updates the same rows instead of making copies.
            </p>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Lock className="size-4 text-amber-500" />
              Your token
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              Your Canvas token is encrypted with AES-256-GCM and never leaves this
              server except in requests to Canvas.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

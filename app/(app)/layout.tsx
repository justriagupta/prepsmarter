import { eq } from "drizzle-orm";
import { AppShell } from "@/components/app-shell";
import { db } from "@/lib/db";
import { studyDays } from "@/lib/db/schema";
import { requireUser } from "@/lib/session";
import { summarizeStreak } from "@/lib/streak";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  const rows = await db
    .select({ day: studyDays.day })
    .from(studyDays)
    .where(eq(studyDays.userId, user.id));

  const streak = summarizeStreak(rows.map((row) => row.day));

  return (
    <AppShell
      user={{ name: user.name, email: user.email }}
      streak={streak}
    >
      {children}
    </AppShell>
  );
}

import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft, Sparkles } from "lucide-react";
import { GenerateForm } from "@/components/generate-form";
import { aiProviderLabel, isAiConfigured } from "@/lib/ai";
import { db } from "@/lib/db";
import { courses, decks } from "@/lib/db/schema";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function GeneratePage({
  searchParams,
}: {
  searchParams: Promise<{ deck?: string }>;
}) {
  const user = await requireUser();
  const { deck } = await searchParams;

  const [deckRows, courseRows] = await Promise.all([
    db
      .select({ id: decks.id, name: decks.name })
      .from(decks)
      .where(eq(decks.userId, user.id))
      .orderBy(asc(decks.name)),
    db
      .select({ id: courses.id, name: courses.name })
      .from(courses)
      .where(eq(courses.userId, user.id))
      .orderBy(asc(courses.name)),
  ]);

  const configured = isAiConfigured();
  const provider = aiProviderLabel();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/flashcards"
          className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-800"
        >
          <ArrowLeft className="size-3.5" />
          All decks
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Generate flashcards</h1>
            <p className="mt-1 text-sm text-stone-600">
              Paste a page of notes or describe a topic — review the cards, then save them.
            </p>
          </div>
          {configured ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <Sparkles className="size-3.5" />
              {provider}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-500">
              AI not connected
            </span>
          )}
        </div>
      </div>

      <GenerateForm
        decks={deckRows}
        courses={courseRows}
        configured={configured}
        provider={provider}
        defaultDeckId={deck ?? ""}
      />
    </div>
  );
}

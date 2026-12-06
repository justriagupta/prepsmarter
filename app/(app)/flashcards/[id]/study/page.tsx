import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { Layers } from "lucide-react";
import { StudySession } from "@/components/study-session";
import { db } from "@/lib/db";
import { cards, decks } from "@/lib/db/schema";
import { shuffle } from "@/lib/quiz";
import { buttonStyles } from "@/lib/ui";
import { requireUser } from "@/lib/session";

export default async function StudyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();

  const [deck] = await db
    .select()
    .from(decks)
    .where(and(eq(decks.id, id), eq(decks.userId, user.id)))
    .limit(1);

  if (!deck) notFound();

  const cardRows = await db
    .select()
    .from(cards)
    .where(eq(cards.deckId, deck.id))
    .orderBy(asc(cards.createdAt));

  if (cardRows.length === 0) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-10 text-center">
        <Layers className="mx-auto size-8 text-stone-300" />
        <p className="mt-3 text-sm font-medium">Nothing to study yet</p>
        <p className="mt-1 text-sm text-stone-500">
          Add a few cards to <span className="font-medium">{deck.name}</span> first.
        </p>
        <Link
          href={`/flashcards/${deck.id}`}
          className={buttonStyles({ variant: "primary", size: "sm", className: "mt-5" })}
        >
          Add cards
        </Link>
      </div>
    );
  }

  const studyCards = shuffle(cardRows).map(({ id: cardId, front, back }) => ({
    id: cardId,
    front,
    back,
  }));

  return <StudySession deckId={deck.id} deckName={deck.name} cards={studyCards} />;
}

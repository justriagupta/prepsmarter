import { and, asc, count, eq } from "drizzle-orm";
import { Layers } from "lucide-react";
import { DeckCard } from "@/components/deck-card";
import { DeckForm } from "@/components/deck-form";
import { db } from "@/lib/db";
import { cards, courses, decks } from "@/lib/db/schema";
import { requireUser } from "@/lib/session";

export default async function FlashcardsPage() {
  const user = await requireUser();

  const [deckRows, courseRows] = await Promise.all([
    db
      .select({ deck: decks, cardCount: count(cards.id) })
      .from(decks)
      .leftJoin(cards, and(eq(cards.deckId, decks.id)))
      .where(eq(decks.userId, user.id))
      .groupBy(decks.id)
      .orderBy(asc(decks.createdAt)),
    db.select().from(courses).where(eq(courses.userId, user.id)).orderBy(asc(courses.name)),
  ]);

  const coursesById = new Map(courseRows.map((course) => [course.id, course]));

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Flashcards</h1>
        <p className="mt-1 text-sm text-stone-600">
          Build decks as you go. Study mode flips cards; quiz mode tests you with
          multiple choice.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {deckRows.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-100 to-fuchsia-100 text-violet-600">
                <Layers className="size-6" />
              </span>
              <p className="mt-3 text-sm font-medium">No decks yet</p>
              <p className="mt-1 text-sm text-stone-500">
                Create your first deck and add a few cards — you can do it in a minute.
              </p>
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {deckRows.map(({ deck, cardCount }) => (
                <li key={deck.id}>
                  <DeckCard
                    deck={deck}
                    cardCount={Number(cardCount)}
                    course={deck.courseId ? (coursesById.get(deck.courseId) ?? null) : null}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        <section className="h-fit rounded-2xl border border-stone-200 bg-white p-4">
          <h2 className="text-sm font-semibold">New deck</h2>
          <p className="mt-0.5 text-xs text-stone-500">
            Tip: keep decks small. 10–20 cards is ideal for a quick session.
          </p>
          <div className="mt-3">
            <DeckForm courses={courseRows} />
          </div>
        </section>
      </div>
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { ArrowLeft, BookOpen, Sparkles, Trash2 } from "lucide-react";
import { deleteCard, deleteDeck } from "@/app/actions";
import { CardForm } from "@/components/card-form";
import { CourseBadge } from "@/components/course-badge";
import { db } from "@/lib/db";
import { cards, courses, decks } from "@/lib/db/schema";
import { buttonStyles } from "@/lib/ui";
import { requireUser } from "@/lib/session";

export default async function DeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();

  const [deck] = await db
    .select()
    .from(decks)
    .where(and(eq(decks.id, id), eq(decks.userId, user.id)))
    .limit(1);

  if (!deck) notFound();

  const [cardRows, course] = await Promise.all([
    db.select().from(cards).where(eq(cards.deckId, deck.id)).orderBy(asc(cards.createdAt)),
    deck.courseId
      ? db
          .select()
          .from(courses)
          .where(and(eq(courses.id, deck.courseId), eq(courses.userId, user.id)))
          .limit(1)
          .then((rows) => rows[0] ?? null)
      : Promise.resolve(null),
  ]);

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
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{deck.name}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-stone-500">
              <span>
                {cardRows.length} card{cardRows.length === 1 ? "" : "s"}
              </span>
              {course && <CourseBadge name={course.name} color={course.color} />}
            </div>
            {deck.description && (
              <p className="mt-1 text-sm text-stone-600">{deck.description}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {cardRows.length > 0 && (
              <>
                <Link
                  href={`/flashcards/${deck.id}/study`}
                  className={`${buttonStyles({ variant: "primary", size: "sm" })} whitespace-nowrap`}
                >
                  <BookOpen className="size-3.5" />
                  Study
                </Link>
                <Link
                  href={`/flashcards/${deck.id}/quiz`}
                  className={`${buttonStyles({ variant: "secondary", size: "sm" })} whitespace-nowrap`}
                >
                  Quiz
                </Link>
              </>
            )}
            <Link
              href={`/flashcards/generate?deck=${deck.id}`}
              className={`${buttonStyles({ variant: "ghost", size: "sm" })} whitespace-nowrap`}
            >
              <Sparkles className="size-3.5" />
              Generate
            </Link>
            <form action={deleteDeck}>
              <input type="hidden" name="id" value={deck.id} />
              <button
                type="submit"
                aria-label={`Delete ${deck.name}`}
                title="Delete deck"
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-stone-500 transition-colors hover:bg-danger-soft hover:text-danger"
              >
                <Trash2 className="size-3.5" />
                <span className="hidden sm:inline">Delete deck</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-semibold">Add a card</h2>
        <div className="mt-3">
          <CardForm deckId={deck.id} />
        </div>
      </section>

      <section>
        {cardRows.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center">
            <p className="text-sm font-medium">This deck is empty</p>
            <p className="mt-1 text-sm text-stone-500">
              Add a few cards above, then hit Study or Quiz.
            </p>
          </div>
        ) : (
          <ol className="flex flex-col gap-2.5">
            {cardRows.map((card, index) => (
              <li
                key={card.id}
                className="group flex items-start gap-3 rounded-xl border border-stone-200 bg-white p-4"
              >
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-stone-100 text-xs font-medium text-stone-500">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{card.front}</p>
                  <p className="mt-1 text-sm text-stone-500">{card.back}</p>
                </div>
                <form action={deleteCard}>
                  <input type="hidden" name="id" value={card.id} />
                  <button
                    type="submit"
                    aria-label="Delete card"
                    className="rounded-md p-1.5 text-stone-300 transition-opacity hover:bg-danger-soft hover:text-danger sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </form>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

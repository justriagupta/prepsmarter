import Link from "next/link";
import { BookOpen, Layers, Trash2 } from "lucide-react";
import { deleteDeck } from "@/app/actions";
import { buttonStyles } from "@/lib/ui";
import type { Course, Deck } from "@/lib/db/schema";

export function DeckCard({
  deck,
  cardCount,
  course,
  deleteDeckAction = true,
}: {
  deck: Deck;
  cardCount: number;
  course: Course | null;
  deleteDeckAction?: boolean;
}) {
  const canStudy = cardCount > 0;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-stone-200 bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            href={`/flashcards/${deck.id}`}
            className="block truncate text-sm font-semibold hover:text-indigo-700"
          >
            {deck.name}
          </Link>
          {deck.description && (
            <p className="mt-0.5 line-clamp-2 text-xs text-stone-500">{deck.description}</p>
          )}
        </div>
        {deleteDeckAction && (
          <form action={deleteDeck}>
            <input type="hidden" name="id" value={deck.id} />
            <button
              type="submit"
              aria-label={`Delete ${deck.name}`}
              className="rounded-md p-1.5 text-stone-300 transition-colors hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="size-3.5" />
            </button>
          </form>
        )}
      </div>

      <div className="mt-2 flex items-center gap-2 text-xs text-stone-500">
        <span className="inline-flex items-center gap-1">
          <Layers className="size-3.5" />
          {cardCount} card{cardCount === 1 ? "" : "s"}
        </span>
        {course && (
          <>
            <span aria-hidden>·</span>
            <span className="truncate">{course.name}</span>
          </>
        )}
      </div>

      <div className="mt-auto flex items-center gap-2 pt-3">
        {canStudy ? (
          <>
            <Link
              href={`/flashcards/${deck.id}/study`}
              className={buttonStyles({ variant: "primary", size: "sm" })}
            >
              <BookOpen className="size-3.5" />
              Study
            </Link>
            <Link
              href={`/flashcards/${deck.id}/quiz`}
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              Quiz
            </Link>
          </>
        ) : (
          <Link
            href={`/flashcards/${deck.id}`}
            className={buttonStyles({ variant: "secondary", size: "sm" })}
          >
            Add cards
          </Link>
        )}
      </div>
    </div>
  );
}

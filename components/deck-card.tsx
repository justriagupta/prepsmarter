import Link from "next/link";
import { BookOpen, Layers, Trash2 } from "lucide-react";
import { deleteDeck } from "@/app/actions";
import { courseColor } from "@/lib/colors";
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
  const c = courseColor(course?.color ?? "emerald");

  return (
    <div
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-stone-200/60 ${c.cardHover}`}
    >
      <span className={`absolute inset-x-0 top-0 h-1 ${c.bar}`} aria-hidden />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            href={`/flashcards/${deck.id}`}
            className="block truncate text-sm font-semibold hover:underline"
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
              className="rounded-md p-1.5 text-stone-300 transition-colors hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 className="size-3.5" />
            </button>
          </form>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${c.chip}`}>
          <Layers className="size-3" />
          {cardCount} card{cardCount === 1 ? "" : "s"}
        </span>
        {course && (
          <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 text-stone-500">
            <span className={`size-1.5 shrink-0 rounded-full ${c.dot}`} />
            <span className="truncate">{course.name}</span>
          </span>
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

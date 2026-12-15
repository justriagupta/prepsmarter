import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { Sparkles } from "lucide-react";
import { QuizRunner } from "@/components/quiz-runner";
import { db } from "@/lib/db";
import { cards, decks, quizAttempts } from "@/lib/db/schema";
import { buildQuiz } from "@/lib/quiz";
import { buttonStyles } from "@/lib/ui";
import { requireUser } from "@/lib/session";

export default async function QuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();

  const [deck] = await db
    .select()
    .from(decks)
    .where(and(eq(decks.id, id), eq(decks.userId, user.id)))
    .limit(1);

  if (!deck) notFound();

  const [cardRows, attempts] = await Promise.all([
    db
      .select({ id: cards.id, front: cards.front, back: cards.back })
      .from(cards)
      .where(eq(cards.deckId, deck.id))
      .orderBy(asc(cards.createdAt)),
    db
      .select({ correct: quizAttempts.correct, total: quizAttempts.total })
      .from(quizAttempts)
      .where(and(eq(quizAttempts.userId, user.id), eq(quizAttempts.deckId, deck.id))),
  ]);

  const questions = buildQuiz(cardRows, 10);

  const bestPercent = attempts.reduce<number | null>((best, attempt) => {
    if (attempt.total <= 0) return best;
    const percent = Math.round((attempt.correct / attempt.total) * 100);
    return best === null || percent > best ? percent : best;
  }, null);

  if (questions.length === 0) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-10 text-center">
        <Sparkles className="mx-auto size-8 text-stone-300" />
        <p className="mt-3 text-sm font-medium">Not enough cards for a quiz</p>
        <p className="mt-1 text-sm text-stone-500">
          A quiz needs at least two cards with different answers. Add more to{" "}
          <span className="font-medium">{deck.name}</span> and come back.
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

  return (
    <QuizRunner
      deckId={deck.id}
      deckName={deck.name}
      questions={questions}
      bestPercent={bestPercent}
    />
  );
}

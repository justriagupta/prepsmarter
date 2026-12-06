export type QuizCard = { id: string; front: string; back: string };

export type QuizQuestion = {
  cardId: string;
  prompt: string;
  answer: string;
  options: string[];
};

export function shuffle<T>(input: readonly T[]): T[] {
  const items = [...input];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/**
 * Multiple choice, using the other cards in the deck as distractors.
 * No AI, no API keys — the deck is its own question bank.
 */
export function buildQuiz(cardList: QuizCard[], limit = 10): QuizQuestion[] {
  const usable = cardList.filter((card) => card.front.trim() && card.back.trim());
  if (usable.length < 2) return [];

  return shuffle(usable)
    .slice(0, limit)
    .map((card) => {
      const used = new Set([card.back]);
      const distractors: string[] = [];

      for (const other of shuffle(usable)) {
        if (distractors.length === 3) break;
        if (used.has(other.back)) continue;
        used.add(other.back);
        distractors.push(other.back);
      }

      return {
        cardId: card.id,
        prompt: card.front,
        answer: card.back,
        options: shuffle([card.back, ...distractors]),
      };
    });
}

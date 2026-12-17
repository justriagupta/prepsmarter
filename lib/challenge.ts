export const DAILY_CHALLENGE_CARD_LIMIT = 10;

export type ChallengeSource = {
  deckName: string;
  courseName: string | null;
  courseColor: string | null;
};

export type ChallengeCard = {
  id: string;
  front: string;
  back: string;
  deckId: string;
  deckName: string;
  courseName: string | null;
  courseColor: string | null;
};

export type ChallengePoolCard = ChallengeCard & {
  dueAt: Date | null;
  hasSchedule: boolean;
};

export type MultipleChoiceItem = {
  id: string;
  type: "multiple-choice";
  cardId: string;
  prompt: string;
  answer: string;
  options: string[];
  source: ChallengeSource;
};

export type FillBlankItem = {
  id: string;
  type: "fill-blank";
  cardId: string;
  prompt: string;
  sentence: string;
  answer: string;
  source: ChallengeSource;
};

export type MatchingItem = {
  id: string;
  type: "matching";
  pairs: { cardId: string; front: string; back: string }[];
  rightOrder: number[];
  source: ChallengeSource;
};

export type FlashcardItem = {
  id: string;
  type: "flashcard";
  cardId: string;
  front: string;
  back: string;
  source: ChallengeSource;
};

export type DailyChallengeItem =
  | MultipleChoiceItem
  | FillBlankItem
  | MatchingItem
  | FlashcardItem;

export type DailyChallengeItemType = DailyChallengeItem["type"];

export const CHALLENGE_TYPE_LABELS: Record<DailyChallengeItemType, string> = {
  "multiple-choice": "Multiple choice",
  "fill-blank": "Fill in the blank",
  matching: "Match",
  flashcard: "Flashcard",
};

export const CHALLENGE_TYPE_ORDER: DailyChallengeItemType[] = [
  "multiple-choice",
  "fill-blank",
  "flashcard",
  "matching",
];

export function shuffle<T>(input: readonly T[]): T[] {
  const items = [...input];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function usableCards<T extends { front: string; back: string }>(cards: T[]): T[] {
  return cards.filter((card) => card.front.trim().length > 0 && card.back.trim().length > 0);
}

function interleaveByDeck<T extends ChallengeCard>(cards: T[]): T[] {
  const byDeck = new Map<string, T[]>();
  for (const card of cards) {
    const list = byDeck.get(card.deckId);
    if (list) list.push(card);
    else byDeck.set(card.deckId, [card]);
  }

  const decks = shuffle([...byDeck.values()].map((list) => shuffle(list)));
  const result: T[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const deck of decks) {
      const card = deck.shift();
      if (card) {
        result.push(card);
        added = true;
      }
    }
  }
  return result;
}

/**
 * Pick up to `limit` cards for today's challenge: due cards first, then new
 * cards, then cards that are not due yet. Each group is interleaved across
 * decks so a challenge pulls from every subject instead of only one deck.
 */
export function pickChallengeCards(
  input: ChallengePoolCard[],
  now: Date = new Date(),
  limit: number = DAILY_CHALLENGE_CARD_LIMIT,
): ChallengePoolCard[] {
  const cards = usableCards(input);
  if (cards.length === 0 || limit <= 0) return [];

  const due = cards.filter(
    (card) => card.hasSchedule && card.dueAt !== null && card.dueAt.getTime() <= now.getTime(),
  );
  const fresh = cards.filter((card) => !card.hasSchedule);
  const upcoming = cards
    .filter(
      (card) =>
        card.hasSchedule && card.dueAt !== null && card.dueAt.getTime() > now.getTime(),
    )
    .sort((a, b) => (a.dueAt?.getTime() ?? 0) - (b.dueAt?.getTime() ?? 0));

  const ordered = [
    ...interleaveByDeck(due),
    ...interleaveByDeck(fresh),
    ...interleaveByDeck(upcoming),
  ];
  return ordered.slice(0, limit);
}

function sourceFor(cards: ChallengeCard[]): ChallengeSource {
  const first = cards[0];
  const sameDeck = cards.every((card) => card.deckId === first.deckId);
  if (!sameDeck) {
    return { deckName: "Mixed subjects", courseName: null, courseColor: null };
  }
  return {
    deckName: first.deckName,
    courseName: first.courseName,
    courseColor: first.courseColor,
  };
}

function sourceForCard(card: ChallengeCard): ChallengeSource {
  return {
    deckName: card.deckName,
    courseName: card.courseName,
    courseColor: card.courseColor,
  };
}

function buildOptions(card: ChallengeCard, pool: ChallengeCard[]): string[] {
  const seen = new Set([card.back]);
  const distractors: string[] = [];

  const sameDeck = shuffle(pool.filter((other) => other.deckId === card.deckId));
  const otherDecks = shuffle(pool.filter((other) => other.deckId !== card.deckId));

  for (const other of [...sameDeck, ...otherDecks]) {
    if (distractors.length === 3) break;
    if (seen.has(other.back)) continue;
    seen.add(other.back);
    distractors.push(other.back);
  }

  return shuffle([card.back, ...distractors]);
}

export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isFillCorrect(input: string, answer: string): boolean {
  const given = normalizeAnswer(input);
  return given.length > 0 && given === normalizeAnswer(answer);
}

const STOP_WORDS = new Set([
  "about",
  "after",
  "again",
  "against",
  "always",
  "another",
  "because",
  "before",
  "being",
  "between",
  "could",
  "doing",
  "during",
  "each",
  "every",
  "form",
  "from",
  "have",
  "having",
  "into",
  "itself",
  "kind",
  "made",
  "make",
  "makes",
  "manner",
  "more",
  "most",
  "never",
  "only",
  "other",
  "over",
  "part",
  "people",
  "person",
  "same",
  "should",
  "some",
  "something",
  "substance",
  "such",
  "than",
  "that",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "thing",
  "things",
  "this",
  "those",
  "through",
  "type",
  "under",
  "until",
  "used",
  "using",
  "very",
  "way",
  "what",
  "when",
  "where",
  "which",
  "while",
  "with",
  "without",
  "would",
  "your",
]);

/**
 * Blank out the most meaningful word in a card's answer. Short answers become
 * a single blank where the whole answer is typed. No AI involved.
 */
export function makeFillBlank(card: { front: string; back: string }): {
  sentence: string;
  answer: string;
} {
  const trimmed = card.back.trim();
  const tokens = trimmed.split(/(\s+)/);
  let bestIndex = -1;
  let bestLength = 0;
  let bestWord = "";

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token.trim()) continue;
    const word = token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    if (word.length < 4) continue;
    if (STOP_WORDS.has(word.toLowerCase())) continue;
    // Prefer later words on a tie; the final term is often the key idea.
    if (word.length >= bestLength) {
      bestIndex = i;
      bestLength = word.length;
      bestWord = word;
    }
  }

  if (bestIndex === -1) {
    return { sentence: "_____", answer: trimmed };
  }

  const sentence = tokens
    .map((token, index) => (index === bestIndex ? "_____" : token))
    .join("");
  return { sentence, answer: bestWord };
}

function takeCards(pool: ChallengeCard[], cursor: { value: number }, count: number): ChallengeCard[] {
  const picked: ChallengeCard[] = [];
  const attempts = Math.max(pool.length * 2, count * 2);
  for (let i = 0; i < attempts && picked.length < count; i++) {
    const card = pool[cursor.value % pool.length];
    cursor.value += 1;
    if (!card) continue;
    // Each card in a batch must contribute a distinct pair.
    if (picked.some((item) => item.id === card.id)) continue;
    if (picked.some((item) => item.back === card.back || item.front === card.front)) continue;
    picked.push(card);
  }
  return picked;
}

function planForPoolSize(size: number): DailyChallengeItemType[] {
  if (size <= 1) return ["flashcard", "fill-blank"];
  if (size === 2) return ["multiple-choice", "fill-blank", "flashcard", "matching"];
  if (size === 3) {
    return [
      "multiple-choice",
      "fill-blank",
      "flashcard",
      "matching",
      "multiple-choice",
      "flashcard",
    ];
  }
  return [
    "multiple-choice",
    "fill-blank",
    "flashcard",
    "matching",
    "multiple-choice",
    "fill-blank",
    "flashcard",
    "multiple-choice",
  ];
}

/**
 * Build today's mixed challenge. The pool is at most ten cards; questions draw
 * from it round-robin so every format appears even for a small starter deck.
 */
export function buildDailyChallenge(input: ChallengeCard[]): DailyChallengeItem[] {
  const pool = usableCards(input);
  if (pool.length === 0) return [];

  const plan = planForPoolSize(pool.length);
  const cursor = { value: 0 };
  const items: DailyChallengeItem[] = [];
  const uniqueAnswers = new Set(pool.map((card) => card.back));

  for (const type of plan) {
    const itemId = `${type}-${items.length}`;

    if (type === "multiple-choice") {
      if (uniqueAnswers.size < 2) continue;
      const card = pool[cursor.value % pool.length];
      cursor.value += 1;
      if (!card) continue;
      const options = buildOptions(card, pool);
      if (options.length < 2) continue;
      items.push({
        id: itemId,
        type,
        cardId: card.id,
        prompt: card.front,
        answer: card.back,
        options,
        source: sourceForCard(card),
      });
      continue;
    }

    if (type === "fill-blank") {
      const card = pool[cursor.value % pool.length];
      cursor.value += 1;
      if (!card) continue;
      const { sentence, answer } = makeFillBlank(card);
      items.push({
        id: itemId,
        type,
        cardId: card.id,
        prompt: card.front,
        sentence,
        answer,
        source: sourceForCard(card),
      });
      continue;
    }

    if (type === "flashcard") {
      const card = pool[cursor.value % pool.length];
      cursor.value += 1;
      if (!card) continue;
      items.push({
        id: itemId,
        type,
        cardId: card.id,
        front: card.front,
        back: card.back,
        source: sourceForCard(card),
      });
      continue;
    }

    // Matching: prefer cards from the same deck so the round feels coherent.
    const start = pool[cursor.value % pool.length];
    const sameDeck = pool.filter((card) => card.deckId === start.deckId);
    let candidates = sameDeck.length >= 2 ? sameDeck : pool;
    const needed = Math.min(3, candidates.length);
    let picked = takeCards(candidates, cursor, needed);
    if (picked.length < 2 && candidates !== pool) {
      candidates = pool;
      picked = takeCards(candidates, cursor, needed);
    }
    if (picked.length < 2) continue;

    items.push({
      id: itemId,
      type,
      pairs: picked.map((card) => ({
        cardId: card.id,
        front: card.front,
        back: card.back,
      })),
      rightOrder: shuffle(picked.map((_, index) => index)),
      source: sourceFor(picked),
    });
  }

  return items;
}

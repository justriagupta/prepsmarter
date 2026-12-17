import assert from "node:assert/strict";
import {
  buildDailyChallenge,
  isFillCorrect,
  makeFillBlank,
  pickChallengeCards,
  type ChallengeCard,
  type ChallengePoolCard,
} from "../lib/challenge.ts";
import { nextSchedule } from "../lib/srs.ts";

function makeCard(
  index: number,
  deckId = "deck-a",
  deckName = "Biology",
  courseName: string | null = "Biology 101",
): ChallengeCard {
  return {
    id: `card-${index}`,
    front: `Question ${index}?`,
    back: `Answer term${index}`,
    deckId,
    deckName,
    courseName,
    courseColor: courseName ? "emerald" : null,
  };
}

const sixCards = Array.from({ length: 6 }, (_, i) => makeCard(i));
const challenge = buildDailyChallenge(sixCards);
assert.deepEqual(
  challenge.map((item) => item.type),
  [
    "multiple-choice",
    "fill-blank",
    "flashcard",
    "matching",
    "multiple-choice",
    "fill-blank",
    "flashcard",
    "multiple-choice",
  ],
  "challenge mixes every format in a predictable rhythm",
);

for (const item of challenge) {
  assert.ok(item.source.deckName.length > 0, "every item carries its subject label");
  if (item.type === "multiple-choice") {
    assert.ok(item.options.includes(item.answer), "multiple choice includes the answer");
    assert.equal(new Set(item.options).size, item.options.length, "options are unique");
    assert.ok(item.options.length >= 2, "multiple choice has distractors");
  }
  if (item.type === "fill-blank") {
    assert.ok(item.sentence.includes("_____"), "fill in the blank contains a blank");
    assert.ok(item.answer.length > 0, "fill in the blank has an answer");
  }
  if (item.type === "matching") {
    assert.ok(item.pairs.length >= 2, "matching needs at least two pairs");
    assert.equal(new Set(item.pairs.map((pair) => pair.cardId)).size, item.pairs.length);
    assert.deepEqual(
      [...item.rightOrder].sort((a, b) => a - b),
      item.pairs.map((_, index) => index),
      "right side is a full permutation of pairs",
    );
  }
}

const threeCardTypes = new Set(buildDailyChallenge(sixCards.slice(0, 3)).map((item) => item.type));
assert.deepEqual(
  threeCardTypes,
  new Set(["multiple-choice", "fill-blank", "flashcard", "matching"]),
  "a small deck still gets all four formats",
);

const twoItems = buildDailyChallenge(sixCards.slice(0, 2));
assert.deepEqual(
  twoItems.map((item) => item.type),
  ["multiple-choice", "fill-blank", "flashcard", "matching"],
  "two cards cover all four formats",
);

const singleItems = buildDailyChallenge(sixCards.slice(0, 1));
assert.deepEqual(
  singleItems.map((item) => item.type),
  ["flashcard", "fill-blank"],
  "a single card falls back to flashcard and fill in the blank",
);
assert.equal(buildDailyChallenge([]).length, 0, "empty deck has no challenge");

const duplicates = buildDailyChallenge([
  { ...makeCard(0), back: "same answer" },
  { ...makeCard(1), back: "same answer" },
  { ...makeCard(2), back: "different answer" },
]);
for (const item of duplicates) {
  if (item.type === "multiple-choice") {
    assert.equal(new Set(item.options).size, item.options.length, "duplicate backs do not duplicate options");
  }
}

const blanked = makeFillBlank({
  front: "What is a catalyst?",
  back: "A substance that speeds a reaction without being consumed",
});
assert.equal(blanked.answer, "consumed");
assert.ok(blanked.sentence.includes("_____"));
assert.ok(!blanked.sentence.includes("consumed"));
const shortBlanked = makeFillBlank({ front: "Powerhouse?", back: "Mitochondria" });
assert.deepEqual(shortBlanked, { sentence: "_____", answer: "Mitochondria" });
assert.ok(isFillCorrect("  mitochondria! ", "Mitochondria"), "answers ignore case and punctuation");
assert.ok(!isFillCorrect("", "Mitochondria"));
assert.ok(!isFillCorrect("mito chondria", "Mitochondria"));

const now = new Date("2026-01-10T12:00:00Z");
const day = 24 * 60 * 60 * 1000;
const future = new Date(now.getTime() + 5 * day);
const past = new Date(now.getTime() - day);

const pool: ChallengePoolCard[] = [
  { ...makeCard(0, "deck-a"), dueAt: future, hasSchedule: true },
  { ...makeCard(1, "deck-b", "History", "World History"), dueAt: future, hasSchedule: true },
  { ...makeCard(2, "deck-a"), dueAt: null, hasSchedule: false },
  { ...makeCard(3, "deck-b", "History", "World History"), dueAt: null, hasSchedule: false },
  { ...makeCard(4, "deck-a"), dueAt: past, hasSchedule: true },
  { ...makeCard(5, "deck-b", "History", "World History"), dueAt: null, hasSchedule: false },
  { ...makeCard(6, "deck-a"), dueAt: new Date(now.getTime() + day), hasSchedule: true },
  { ...makeCard(7, "deck-b", "History", "World History"), dueAt: new Date(now.getTime() + 2 * day), hasSchedule: true },
  { ...makeCard(8, "deck-a"), dueAt: null, hasSchedule: false },
  { ...makeCard(9, "deck-b", "History", "World History"), dueAt: null, hasSchedule: false },
  { ...makeCard(10, "deck-a"), dueAt: new Date(now.getTime() + 3 * day), hasSchedule: true },
  { ...makeCard(11, "deck-b", "History", "World History"), dueAt: new Date(now.getTime() + 4 * day), hasSchedule: true },
];

const picked = pickChallengeCards(pool, now, 10);
assert.equal(picked.length, 10, "picks at most ten cards");
assert.equal(picked[0].id, "card-4", "overdue card comes first");
assert.ok(
  ["card-2", "card-3", "card-5", "card-8", "card-9"].includes(picked[1].id),
  "new cards come before upcoming ones",
);
assert.equal(new Set(picked.map((card) => card.deckId)).size, 2, "picks from multiple subjects");
assert.ok(
  picked.slice(0, 6).some((card) => card.deckId === "deck-a") &&
    picked.slice(0, 6).some((card) => card.deckId === "deck-b"),
  "subjects are interleaved",
);

const t0 = new Date("2026-01-01T12:00:00Z");
const good1 = nextSchedule(null, "good", t0);
assert.equal(good1.intervalDays, 1);
assert.equal(good1.repetitions, 1);
assert.equal(good1.dueAt.getTime(), t0.getTime() + day);
const good2 = nextSchedule(good1, "good", t0);
assert.equal(good2.intervalDays, 3);
assert.equal(good2.repetitions, 2);
const good3 = nextSchedule(good2, "good", t0);
assert.equal(good3.intervalDays, 8);
const again = nextSchedule(good3, "again", t0);
assert.equal(again.intervalDays, 0);
assert.equal(again.repetitions, 0);
assert.equal(again.lapses, 1);
assert.ok(again.dueAt.getTime() > t0.getTime());
const easyNew = nextSchedule(null, "easy", t0);
assert.equal(easyNew.intervalDays, 2);
assert.equal(easyNew.ease, 2.65);
const hardNew = nextSchedule(null, "hard", t0);
assert.equal(hardNew.intervalDays, 1);
assert.equal(hardNew.ease, 2.35);

console.log(
  "challenge ok:",
  challenge.length,
  "items from",
  sixCards.length,
  "cards; SRS good intervals:",
  [good1.intervalDays, good2.intervalDays, good3.intervalDays].join(" → "),
);

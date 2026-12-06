import { buildQuiz } from "../lib/quiz.ts";

const cards = Array.from({ length: 12 }, (_, i) => ({
  id: `c${i}`,
  front: `Question ${i}`,
  back: `Answer ${i}`,
}));

const questions = buildQuiz(cards, 8);
if (questions.length !== 8) throw new Error("expected 8 questions");
for (const q of questions) {
  if (!q.options.includes(q.answer)) throw new Error(`missing answer for ${q.prompt}`);
  if (new Set(q.options).size !== q.options.length) throw new Error("duplicate option");
  if (q.options.length < 2) throw new Error("not enough options");
}
if (buildQuiz(cards.slice(0, 1)).length !== 0) throw new Error("single-card quiz should be empty");

// Same-answer duplicates must not produce duplicate options.
const dupes = buildQuiz(
  [
    { id: "a", front: "Qa", back: "same" },
    { id: "b", front: "Qb", back: "same" },
    { id: "c", front: "Qc", back: "other" },
  ],
  10,
);
for (const q of dupes) {
  if (new Set(q.options).size !== q.options.length) throw new Error("duplicate option from duplicate answers");
}

console.log("quiz generator ok:", questions.length, "questions, sample options:", questions[0].options.length);

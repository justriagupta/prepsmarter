import assert from "node:assert/strict";
import { extractJson, JsonExtractionError, looksTruncated } from "../lib/json-repair.ts";

const deck = {
  deckName: "Water Cycle",
  cards: [{ front: "Evaporation", back: "Liquid water becomes vapor." }],
};

// Plain JSON.
assert.deepEqual(extractJson(JSON.stringify(deck)), deck);

// Fenced JSON with prose around it.
assert.deepEqual(
  extractJson(`Sure! Here are your cards:\n\n\`\`\`json\n${JSON.stringify(deck)}\n\`\`\`\nEnjoy!`),
  deck,
);

// Code fence without a language tag.
assert.deepEqual(extractJson(`\`\`\`\n${JSON.stringify(deck, null, 2)}\n\`\`\``), deck);

// Trailing commas.
assert.deepEqual(
  extractJson('{"deckName":"Space","cards":[{"front":"A","back":"B",},],}'),
  { deckName: "Space", cards: [{ front: "A", back: "B" }] },
);

// Literal newlines and tabs inside a string value.
assert.deepEqual(
  extractJson('{"deckName":"Bio","cards":[{"front":"Steps?","back":"First\nSecond\tThird"}]}'),
  { deckName: "Bio", cards: [{ front: "Steps?", back: "First\nSecond\tThird" }] },
);

// Smart quotes around keys/values.
assert.deepEqual(
  extractJson("{\u201CdeckName\u201D:\u201CArt\u201D,\u201Ccards\u201D:[{\u201Cfront\u201D:\u201CQ\u201D,\u201Cback\u201D:\u201CA\u201D}]}"),
  { deckName: "Art", cards: [{ front: "Q", back: "A" }] },
);

// A bare cards array is accepted.
assert.deepEqual(extractJson('[{"front":"Q","back":"A"}]'), {
  cards: [{ front: "Q", back: "A" }],
});

// Braces and quotes inside strings must not confuse the scanner.
assert.deepEqual(
  extractJson('Here: {"deckName":"Code","cards":[{"front":"What is {}?","back":"A \\"block\\"."}]}'),
  { deckName: "Code", cards: [{ front: "What is {}?", back: 'A "block".' }] },
);

// Truncated output is detected and rejected.
const truncated = '{"deckName":"Trunc","cards":[{"front":"A","back":"B"},{"front":"C","ba';
assert.equal(looksTruncated(truncated), true);
assert.throws(() => extractJson(truncated), JsonExtractionError);
assert.equal(looksTruncated(JSON.stringify(deck)), false);

console.log("json repair ok:", 9, "cases");

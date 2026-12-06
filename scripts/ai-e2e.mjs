import { chromium } from "playwright-core";

// Exercises the AI flashcard flow against a mock OpenAI-compatible server.
// Start the app with:
//   OPENAI_API_KEY=mock AI_BASE_URL=http://localhost:4444/v1 AI_MODEL=mock-model npm run dev
// and the mock with:
//   node scripts/mock-ai-server.mjs
const BASE = process.env.BASE_URL || "http://localhost:3000";
const email = `ai+${Date.now()}@school.edu`;
const password = "studyhard123";

function ok(condition, label) {
  if (!condition) throw new Error(`FAILED: ${label}`);
  console.log(`  ✓ ${label}`);
}

const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
page.setDefaultTimeout(25000);

try {
  console.log("Sign up");
  await page.goto(`${BASE}/signup`);
  await page.fill('input[name="name"]', "AI Tester");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/dashboard");

  console.log("Generate from notes");
  await page.goto(`${BASE}/flashcards/generate`);
  ok(await page.getByText(/Local ·|OpenAI ·|Anthropic ·/).first().isVisible(), "provider is shown as connected");

  const notes =
    "Cell biology lecture 3. Mitosis is the process of cell division that produces two identical daughter cells. " +
    "Osmosis is the movement of water across a semipermeable membrane toward higher solute concentration. " +
    "ATP is the main energy currency of the cell, produced mostly in the mitochondria.";
  await page.locator("textarea").first().fill(notes);
  await page.getByRole("button", { name: /Generate \d+ cards/ }).click();

  await page.getByText(/Preview ·/).waitFor();
  const previewText = await page.getByText(/Preview ·/).first().innerText();
  ok(/3 cards/.test(previewText), "preview shows generated cards");

  console.log("Edit before saving");
  await page.getByLabel("Card 1 front").fill("What is mitosis, in one line?");
  await page.screenshot({ path: ".screenshots/ai-generate.png", fullPage: true });

  await page.getByRole("button", { name: /Save 3 cards/ }).click();
  await page.waitForURL("**/flashcards/**");
  await page.getByRole("heading", { name: "Mock Cell Biology" }).waitFor();
  ok((await page.getByText("3 cards").count()) > 0, "saved deck has 3 cards");
  ok(await page.getByText("What is mitosis, in one line?").isVisible(), "edited card text persisted");
  ok(await page.getByText("What is osmosis?").isVisible(), "unedited cards persisted");
  await page.screenshot({ path: ".screenshots/ai-deck.png", fullPage: true });

  console.log("Generate from a topic");
  await page.goto(`${BASE}/flashcards/generate`);
  await page.getByRole("button", { name: "From a topic" }).click();
  await page.locator("textarea").first().fill(
    "I have a Spanish 2 midterm on preterite vs imperfect. Teach me when to use each tense, the regular endings, and the most common irregular verbs, with examples.",
  );
  await page.getByRole("button", { name: /Generate \d+ cards/ }).click();
  await page.getByText(/Preview ·/).waitFor();
  ok(true, "topic mode also generates a preview");

  console.log("\nAll AI checks passed. User:", email);
} finally {
  await browser.close();
}

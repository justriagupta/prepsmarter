import { chromium } from "playwright-core";

const BASE = "http://localhost:3000";
const email = `challenge+${Date.now()}@school.edu`;
const password = "studyhard123";

function ok(condition, label) {
  if (!condition) throw new Error(`FAILED: ${label}`);
  console.log(`  ✓ ${label}`);
}

function normalize(value) {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

const biologyPairs = [
  ["Powerhouse of the cell?", "Mitochondria"],
  ["Basic unit of life?", "Cell"],
  ["Carries genetic instructions?", "DNA"],
];
const historyPairs = [
  ["First US president?", "Washington"],
  ["Built the ancient pyramids?", "Egyptians"],
  ["Government document beginning We the People?", "Constitution"],
];
const allPairs = [...biologyPairs, ...historyPairs];

const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultTimeout(15000);

async function createDeckWithCards(courseName, deckName, pairs) {
  await page.goto(`${BASE}/flashcards`);
  await page.fill('section input[name="name"]', deckName);
  await page.selectOption('section select[name="courseId"]', { label: courseName });
  await page.getByRole("button", { name: "Add deck" }).click();
  const deckRow = page.locator("li").filter({ hasText: deckName });
  await deckRow.waitFor();
  await deckRow.getByRole("link", { name: "Add cards" }).click();
  await page.waitForURL("**/flashcards/**");

  for (const [front, back] of pairs) {
    await page.fill('textarea[name="front"]', front);
    await page.fill('textarea[name="back"]', back);
    await page.getByRole("button", { name: "Add card" }).click();
    await page.getByText(front).first().waitFor();
  }
}

try {
  console.log("Sign up and create two subjects");
  await page.goto(`${BASE}/signup`);
  await page.fill('input[name="name"]', "Jordan Lee");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/dashboard");

  await page.goto(`${BASE}/courses`);
  for (const [name, color] of [
    ["Biology", "emerald"],
    ["World History", "rose"],
  ]) {
    await page.fill('input[name="name"]', name);
    await page.locator(`input[name="color"][value="${color}"]`).check({ force: true });
    await page.getByRole("button", { name: "Add course" }).click();
    await page.getByText(name).first().waitFor();
  }
  ok(true, "two courses created");

  console.log("Dashboard before cards exist");
  await page.goto(`${BASE}/dashboard`);
  ok(
    await page.getByText(/Add a few cards to a deck/).isVisible(),
    "dashboard explains how to unlock the challenge",
  );
  ok(
    await page.getByRole("link", { name: "Add cards" }).isVisible(),
    "empty challenge points to flashcards",
  );

  console.log("Create decks and cards across subjects");
  await createDeckWithCards("Biology", "Cell terms", biologyPairs);
  await createDeckWithCards("World History", "History terms", historyPairs);
  ok(true, "six cards added across two decks");

  console.log("Dashboard daily challenge");
  await page.goto(`${BASE}/dashboard`);
  await page.getByRole("heading", { name: "Today's mixed review" }).waitFor();
  for (const label of ["Multiple choice", "Fill in the blank", "Flashcards", "Matching"]) {
    ok(await page.getByText(label, { exact: true }).first().isVisible(), `challenge advertises ${label}`);
  }
  ok(
    await page.getByText(/6 cards ready for review/).isVisible(),
    "challenge summarises how many cards are ready",
  );
  await page.getByRole("link", { name: "Start challenge" }).click();
  await page.waitForURL("**/challenge");
  ok(true, "start button opens the challenge");

  console.log("Play mixed challenge");
  const seen = new Set();
  let didResumeCheck = false;
  let guard = 0;

  while (guard < 15) {
    guard += 1;
    if ((await page.getByTestId("challenge-result").count()) > 0) break;
    await page.getByTestId("challenge-question").waitFor();

    const progress = normalize(await page.getByTestId("challenge-progress").innerText());
    const [currentRaw, totalRaw] = progress.split("/").map((part) => part.trim());
    const isLast = Number(currentRaw) === Number(totalRaw);
    const question = page.getByTestId("challenge-question");
    const type = await question.getAttribute("data-challenge-type");
    seen.add(type);

    if (type === "multiple-choice") {
      const text = await question.innerText();
      const pair = allPairs.find(([front]) => text.includes(front));
      if (!pair) throw new Error(`Could not identify multiple-choice card from: ${text}`);
      await question.getByTestId("challenge-option").filter({ hasText: pair[1] }).click();
      await question.getByText("Correct.").waitFor();
      await question.getByTestId("challenge-next").click();
    } else if (type === "fill-blank") {
      const text = (await question.innerText()).toLowerCase();
      const pair = allPairs.find(([front]) => text.includes(front.toLowerCase()));
      if (!pair) throw new Error(`Could not identify fill-blank card from: ${text}`);
      await question.getByTestId("challenge-fill-input").fill(pair[1]);
      await question.getByTestId("challenge-check").click();
      await question.getByText("Correct.").waitFor();
      await question.getByTestId("challenge-next").click();
    } else if (type === "flashcard") {
      await question.getByTestId("challenge-flashcard").click();
      await page.waitForTimeout(550);
      await question.getByTestId("challenge-rate-good").click();
      await question.getByTestId("challenge-next").click();
    } else if (type === "matching") {
      const terms = question.getByTestId("challenge-match-term");
      const count = await terms.count();
      ok(count >= 2, "matching round shows at least two pairs");
      for (let i = 0; i < count; i += 1) {
        const front = normalize(await terms.nth(i).innerText());
        const pair = allPairs.find(([candidate]) => candidate === front);
        if (!pair) throw new Error(`Unknown matching term: ${front}`);
        await terms.nth(i).click();
        await question.getByTestId("challenge-match-definition").filter({ hasText: pair[1] }).click();
      }
      await question.getByText(/All matched/).waitFor();
      await question.getByTestId("challenge-next").click();
    } else {
      throw new Error(`Unknown challenge item type: ${type}`);
    }

    if (isLast) {
      await page.getByTestId("challenge-result").waitFor();
      break;
    }

    const expected = `${Number(currentRaw) + 1} / ${totalRaw}`;
    await page.waitForFunction(
      (value) =>
        (document.querySelector('[data-testid="challenge-progress"]')?.textContent ?? "")
          .replace(/\s+/g, " ")
          .trim() === value,
      expected,
    );

    if (!didResumeCheck) {
      didResumeCheck = true;
      await page.waitForTimeout(300);
      await page.reload();
      await page.getByTestId("challenge-question").waitFor();
      const resumed = normalize(await page.getByTestId("challenge-progress").innerText());
      ok(resumed === expected, "in-progress challenge resumes after reload");
    }
  }

  for (const type of ["multiple-choice", "fill-blank", "flashcard", "matching"]) {
    ok(seen.has(type), `challenge included a ${type} question`);
  }

  console.log("Results and persistence");
  const result = page.getByTestId("challenge-result");
  await result.waitFor();
  ok(normalize(await result.innerText()) === "You got 8 of 8 correct.", "all correct answers are scored");
  ok(await page.getByText("Daily Challenge complete").isVisible(), "completion screen is shown");
  ok(await page.getByText("Perfect mix").isVisible(), "perfect score earns a badge");
  ok(await page.getByText("Best run: 8 in a row").isVisible(), "combo run is reported");
  await page.screenshot({ path: ".screenshots/daily-challenge-complete.png", fullPage: true });

  await page.waitForTimeout(1000);
  await page.getByRole("link", { name: "Back to dashboard" }).click();
  await page.waitForURL("**/dashboard");
  await page.getByRole("heading", { name: /Today's challenge is complete/ }).waitFor();
  ok(
    await page.getByText(/Done for today — 8\/8 correct\./).isVisible(),
    "dashboard remembers today's result",
  );
  await page.getByRole("link", { name: "See today's result" }).click();
  await page.waitForURL("**/challenge");
  await page.getByTestId("challenge-result").waitFor();
  ok(
    normalize(await page.getByTestId("challenge-result").innerText()) === "You got 8 of 8 correct.",
    "reopening the challenge shows the saved result",
  );

  console.log("\nAll challenge checks passed. User:", email);
} finally {
  await browser.close();
}

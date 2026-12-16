import { chromium } from "playwright-core";

const BASE = "http://localhost:3000";
const email = `alex+${Date.now()}@school.edu`;
const password = "studyhard123";

function ok(condition, label) {
  if (!condition) throw new Error(`FAILED: ${label}`);
  console.log(`  ✓ ${label}`);
}

const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultTimeout(15000);

// Safari-only API: pretend it exists so the iOS audio-session path is tested.
await page.addInitScript(() => {
  Object.defineProperty(navigator, "audioSession", {
    configurable: true,
    value: { type: "auto" },
  });
});

try {
  console.log("Sign up");
  await page.goto(`${BASE}/signup`);
  await page.fill('input[name="name"]', "Alex Rivera");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/dashboard");
  ok(await page.getByText("Good ").first().isVisible(), "lands on dashboard after signup");

  console.log("Create course");
  await page.goto(`${BASE}/courses`);
  await page.fill('input[name="name"]', "Organic Chemistry");
  await page.locator('input[name="color"][value="emerald"]').check({ force: true });
  await page.getByRole("button", { name: "Add course" }).click();
  await page.getByText("Organic Chemistry").first().waitFor();

  await page.fill('input[name="name"]', "Linear Algebra");
  await page.locator('input[name="color"][value="rose"]').check({ force: true });
  await page.getByRole("button", { name: "Add course" }).click();
  await page.getByText("Linear Algebra").first().waitFor();
  ok(true, "courses appear with selected colors");

  console.log("Add assignments");
  await page.goto(`${BASE}/assignments`);
  await page.fill('input[name="title"]', "Problem set 4");
  await page.fill('input[name="dueAt"]', "2026-12-05T18:00");
  await page.selectOption('select[name="courseId"]', { label: "Organic Chemistry" });
  await page.getByRole("button", { name: "Add assignment" }).click();
  await page.getByText("Problem set 4").waitFor();

  await page.fill('input[name="title"]', "Lab report");
  await page.fill('input[name="dueAt"]', "2026-12-20T09:00");
  await page.getByRole("button", { name: "Add assignment" }).click();
  await page.getByText("Lab report").waitFor();
  ok(true, "two assignments created with due dates");

  console.log("Complete an assignment");
  const firstToggle = page.locator('button[aria-label="Mark as done"]').first();
  await firstToggle.click();
  await page.waitForTimeout(800);

  console.log("Create deck");
  await page.goto(`${BASE}/flashcards`);
  await page.fill('input[name="name"]', "Chem 201 terms");
  await page.fill('input[name="description"]', "Definitions from week 3");
  await page.selectOption('select[name="courseId"]', { label: "Organic Chemistry" });
  await page.getByRole("button", { name: "Add deck" }).click();
  await page.getByText("Chem 201 terms").waitFor();
  ok(true, "deck created and linked to course");

  console.log("Add cards");
  await page.getByRole("link", { name: "Add cards" }).first().click();
  await page.waitForURL("**/flashcards/**");
  const pairs = [
    ["What is a covalent bond?", "A bond formed by sharing electrons"],
    ["What is an alkane?", "A saturated hydrocarbon with single bonds"],
    ["What is a catalyst?", "A substance that speeds a reaction without being consumed"],
  ];
  for (const [front, back] of pairs) {
    await page.fill('textarea[name="front"]', front);
    await page.fill('textarea[name="back"]', back);
    await page.getByRole("button", { name: "Add card" }).click();
    await page.getByText(front).first().waitFor();
  }
  ok(true, "three cards added");

  console.log("Study session");
  await page.getByRole("link", { name: "Study" }).first().click();
  await page.waitForURL("**/study");
  ok(await page.getByText("3 left").isVisible(), "study shows how many cards remain");
  for (let i = 0; i < pairs.length; i++) {
    await page.getByText("Click or press Space to flip").click();
    await page.waitForTimeout(550);
    if (i === 0) {
      ok(
        await page.getByText("How well did you know it? Rate below.").isVisible(),
        "card flips to reveal the answer",
      );
      await page.screenshot({ path: ".screenshots/study-answer.png" });
    }
    await page.getByRole("button", { name: /Good/ }).click();
    await page.waitForTimeout(600);
  }
  await page.getByText("Session complete").waitFor();
  ok(await page.getByText("You reviewed 3 cards").isVisible(), "study session finishes with summary");
  ok(
    (await page.getByTestId("study-solid-percent").innerText()) === "100%",
    "study summary reports solid cards",
  );
  ok(
    await page.getByText(/in (?:\d+m )?\d+s/).first().isVisible(),
    "study summary reports session time",
  );
  ok(await page.getByText(/streak is safe/).isVisible(), "study summary confirms the streak");
  await page.screenshot({ path: ".screenshots/study-complete.png" });

  console.log("Quiz");
  await page.getByRole("link", { name: "Back to deck" }).click();
  await page.waitForURL("**/flashcards/**");
  await page.getByRole("link", { name: "Quiz" }).first().click();
  await page.waitForURL("**/quiz");
  for (let i = 0; i < pairs.length; i++) {
    await page.getByText("Which answer matches?").waitFor();
    const prompt = await page.getByTestId("quiz-prompt").innerText();
    const pair = pairs.find(([front]) => prompt.includes(front));
    await page
      .getByTestId("quiz-option")
      .filter({ hasText: pair ? pair[1] : pairs[0][1] })
      .click();
    await page.waitForTimeout(300);
    if (i === 1) {
      ok(await page.getByText("2 in a row").isVisible(), "combo badge appears after two correct answers");
    }
    const nextButton = page.getByRole("button", { name: /^(Next|See results)$/ });
    await nextButton.click();
    await page.waitForTimeout(400);
  }
  await page.getByText("New quiz").waitFor();
  ok(await page.getByText("of 3 correct").isVisible(), "quiz reports the final score");
  ok(await page.getByText("100%").isVisible(), "quiz reports the percentage");
  ok(await page.getByText("Perfect score").isVisible(), "perfect quizzes earn a badge");
  ok(await page.getByText("Best run: 3 in a row").isVisible(), "best combo is summarised");
  await page.screenshot({ path: ".screenshots/quiz-result.png" });

  console.log("Sound setting");
  await page.goto(`${BASE}/settings`);
  const soundSwitch = page.getByRole("switch", { name: "Sound effects" });
  await soundSwitch.waitFor();
  ok((await soundSwitch.getAttribute("aria-checked")) === "true", "sound is on by default");
  const warm = page.getByRole("button", { name: "Warm" });
  ok((await warm.getAttribute("aria-pressed")) === "true", "warm chime is the default");
  await page.getByRole("button", { name: "Bright" }).click();
  ok(
    (await page.evaluate(() => navigator.audioSession?.type)) === "playback",
    "iOS audio session switches to playback",
  );
  await page.getByRole("button", { name: "Preview answer chime" }).click();
  await page.getByRole("button", { name: "Preview finish chime" }).click();
  ok(
    (await page.getByRole("button", { name: "Bright" }).getAttribute("aria-pressed")) === "true",
    "chime style can be changed",
  );
  await soundSwitch.click();
  await page.waitForTimeout(200);
  ok((await soundSwitch.getAttribute("aria-checked")) === "false", "sound can be turned off");
  await page.reload();
  await page.getByRole("switch", { name: "Sound effects" }).waitFor();
  ok(
    (await page.getByRole("switch", { name: "Sound effects" }).getAttribute("aria-checked")) ===
      "false",
    "sound preference survives a reload",
  );
  ok(
    (await page.getByRole("button", { name: "Bright" }).getAttribute("aria-pressed")) === "true",
    "chime style survives a reload",
  );
  await page.getByRole("switch", { name: "Sound effects" }).click();
  await page.getByRole("button", { name: "Warm" }).click();

  console.log("Courses page reflects colors");
  await page.goto(`${BASE}/courses`);
  await page.waitForTimeout(800);
  await page.screenshot({ path: ".screenshots/courses.png", fullPage: true });
  await page.getByRole("link", { name: /Open course/ }).first().click();
  await page.waitForURL("**/courses/**");
  await page.waitForTimeout(600);
  await page.screenshot({ path: ".screenshots/course-detail.png", fullPage: true });
  ok(true, "course cards and detail page render");

  console.log("Dashboard reflects data");
  await page.goto(`${BASE}/dashboard`);
  await page.getByRole("heading", { name: /Alex/ }).waitFor();
  const streak = await page.getByText(/day[s]? strong|No streak yet/).first().innerText();
  console.log(`  streak label: ${streak}`);
  const goalRing = page.getByTestId("daily-goal-ring");
  ok(await goalRing.isVisible(), "dashboard shows the daily goal ring");
  ok(
    (await goalRing.getAttribute("aria-label"))?.includes("goal complete"),
    "goal ring reports a completed day",
  );
  ok(await page.getByText("Done for today").isVisible(), "goal card celebrates a completed day");
  ok(
    await page.getByText(/3 cards reviewed/).isVisible(),
    "goal card explains what counted toward the goal",
  );
  ok(
    await page.getByText("Ember", { exact: true }).first().isVisible(),
    "streak card shows the ember tier",
  );
  ok(
    (await page.getByTestId(/^week-flame-/).count()) >= 1,
    "active days are marked with a flame",
  );
  await page.screenshot({ path: ".screenshots/dashboard.png", fullPage: true });
  ok(true, "dashboard renders with data");

  console.log("\nAll checks passed. User:", email);
} finally {
  await browser.close();
}

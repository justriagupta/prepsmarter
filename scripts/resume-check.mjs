import { chromium } from "playwright-core";

// Verifies the study-session exit + resume behavior:
// rate one card -> click X -> re-enter -> should land on card 2.
const BASE = process.env.BASE_URL || "http://localhost:3000";
const email = `resume+${Date.now()}@school.edu`;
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
page.setDefaultTimeout(20000);

try {
  console.log("Sign up");
  await page.goto(`${BASE}/signup`);
  await page.fill('input[name="name"]', "Resume Tester");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/dashboard");

  console.log("Create deck with 3 cards");
  await page.goto(`${BASE}/flashcards`);
  await page.fill('input[name="name"]', "Resume deck");
  await page.getByRole("button", { name: "Add deck" }).click();
  await page.getByText("Resume deck").first().waitFor();
  await page.getByRole("link", { name: "Add cards" }).first().click();
  await page.waitForURL("**/flashcards/**");

  const pairs = [
    ["Term one", "Definition one"],
    ["Term two", "Definition two"],
    ["Term three", "Definition three"],
  ];
  for (const [front, back] of pairs) {
    await page.fill('textarea[name="front"]', front);
    await page.fill('textarea[name="back"]', back);
    await page.getByRole("button", { name: "Add card" }).click();
    await page.getByText(front).first().waitFor();
  }

  console.log("Study one card, then exit");
  await page.getByRole("link", { name: "Study" }).first().click();
  await page.waitForURL("**/study");
  await page.getByText("1 / 3").waitFor();
  await page.getByText("Click or press Space to flip").click();
  await page.getByRole("button", { name: /Good/ }).click();
  await page.getByText("2 / 3").waitFor();

  await page.getByRole("link", { name: "Exit study session" }).click();
  await page.waitForURL(/\/flashcards\/[^/]+$/);
  ok(true, "X exits to the deck page");

  console.log("Re-enter and resume");
  await page.getByRole("link", { name: "Study" }).first().click();
  await page.waitForURL("**/study");
  await page.getByText("2 / 3").waitFor();
  ok(true, "re-entering resumes at card 2");

  await page.screenshot({ path: ".screenshots/study-resume.png", fullPage: true });

  console.log("\nResume check passed. User:", email);
} finally {
  await browser.close();
}

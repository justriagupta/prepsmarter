import { chromium } from "playwright-core";

// Live check against the configured provider (spends a few tokens).
// Run with the dev server up and AI_API_KEY configured in .env.local:
//   npm run test:ai:live
const BASE = process.env.BASE_URL || "http://localhost:3000";
const email = `live+${Date.now()}@school.edu`;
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
page.setDefaultTimeout(90000);

try {
  console.log("Sign up");
  await page.goto(`${BASE}/signup`);
  await page.fill('input[name="name"]', "Live Tester");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/dashboard");

  console.log("Generate with the live provider");
  await page.goto(`${BASE}/flashcards/generate`);
  await page.getByText(/OpenRouter ·/).first().waitFor();
  ok(true, "provider pill shows OpenRouter");

  await page.locator("textarea").first().fill(
    "The water cycle: evaporation turns liquid water into vapor, condensation forms clouds, " +
      "precipitation returns water as rain or snow, and collection gathers it in bodies of water. " +
      "Transpiration is water vapor released by plants.",
  );
  await page.getByRole("button", { name: "5", exact: true }).click();
  await page.getByRole("button", { name: /Generate 5 cards/ }).click();

  await page.getByText(/Preview · \d+ cards?/).waitFor();
  const preview = await page.getByText(/Preview · \d+ cards?/).first().innerText();
  ok(/\d+/.test(preview), `preview rendered (${preview.trim()})`);
  await page.screenshot({ path: ".screenshots/ai-live-preview.png", fullPage: true });

  console.log("Save and open the deck");
  await page.getByRole("button", { name: /Save \d+ cards?/ }).click();
  await page.waitForURL(/\/flashcards\/[^/]+$/);
  await page.waitForTimeout(500);

  const heading = (await page.locator("h1").first().innerText()).trim();
  const cardCount = await page.locator("main ol li").count();
  ok(heading.length > 0, `deck saved as "${heading}"`);
  ok(cardCount > 0, `${cardCount} card(s) visible on the deck page`);
  await page.screenshot({ path: ".screenshots/ai-live-deck.png", fullPage: true });

  console.log("\nLive AI check passed. User:", email);
} finally {
  await browser.close();
}

import { chromium } from "playwright-core";

const BASE = "https://prepsmarter.vercel.app";
const email = `check+prodflame+${Date.now()}@school.edu`;
const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

await page.goto(`${BASE}/signup`);
await page.fill('input[name="name"]', "Prod Flame");
await page.fill('input[name="email"]', email);
await page.fill('input[name="password"]', "studyhard123");
await page.getByRole("button", { name: "Create account" }).click();
await page.waitForURL("**/dashboard");
await page.getByTestId("daily-goal-ring").waitFor();

console.log("greeting:", await page.getByRole("heading", { level: 1 }).innerText());
console.log("goal:", await page.getByTestId("daily-goal-ring").getAttribute("aria-label"));
console.log("hint:", await page.getByText(/counts as one/).innerText());
console.log(
  "icon:",
  await page.locator('link[rel="icon"]').first().getAttribute("href"),
);

await page.goto(`${BASE}/assignments`);
await page.fill('input[name="title"]', "Prod flame check");
await page.getByRole("button", { name: "Add assignment" }).click();
await page.getByText("Prod flame check").waitFor();
await page.locator('button[aria-label="Mark as done"]').first().click();
await page.waitForTimeout(900);

await page.goto(`${BASE}/dashboard`);
await page.getByTestId("daily-goal-ring").waitFor();
console.log("after task:", await page.getByTestId("daily-goal-ring").getAttribute("aria-label"));
console.log("breakdown:", await page.getByText(/task done today/).innerText());
console.log(
  "overflow:",
  await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
);
await page.screenshot({ path: ".screenshots/prod-flame-390.png", fullPage: true });
console.log("prod user:", email);

await browser.close();

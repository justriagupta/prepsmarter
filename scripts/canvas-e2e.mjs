import { spawn } from "node:child_process";
import { chromium } from "playwright-core";

// Full Canvas flow against the mock Canvas API.
//   1. npm run mock:canvas
//   2. npm run dev
//   3. npm run test:canvas
const BASE = process.env.BASE_URL || "http://localhost:3000";
const CANVAS_PORT = process.env.MOCK_CANVAS_PORT || "4445";
const CANVAS_URL = `http://localhost:${CANVAS_PORT}`;
const email = `canvas+${Date.now()}@school.edu`;
const password = "studyhard123";

function ok(condition, label) {
  if (!condition) throw new Error(`FAILED: ${label}`);
  console.log(`  ✓ ${label}`);
}

const mock = spawn(process.execPath, ["scripts/mock-canvas-server.mjs"], {
  cwd: process.cwd(),
  env: { ...process.env, MOCK_CANVAS_PORT: CANVAS_PORT },
  stdio: ["ignore", "pipe", "pipe"],
});

mock.stdout.on("data", (data) => process.stdout.write(`[canvas] ${data}`));
mock.stderr.on("data", (data) => process.stderr.write(`[canvas] ${data}`));

const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
page.setDefaultTimeout(30000);

async function importWithFilters({ days, noDueDate, completed }) {
  await page.goto(`${BASE}/settings`);
  await page.getByLabel("Upcoming window").selectOption(String(days));
  const noDue = page.getByLabel("Assignments with no due date");
  if (noDueDate) await noDue.check();
  else await noDue.uncheck();
  const completedBox = page.getByLabel("Include completed assignments");
  if (completed) await completedBox.check();
  else await completedBox.uncheck();
  await page.getByRole("button", { name: "Import now" }).click();
}

try {
  console.log("Sign up");
  await page.goto(`${BASE}/signup`);
  await page.fill('input[name="name"]', "Canvas Tester");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/dashboard");

  console.log("Connect Canvas");
  await page.goto(`${BASE}/settings`);
  await page.getByRole("heading", { name: "Connect Canvas" }).waitFor();
  await page.getByLabel("Canvas address").fill(CANVAS_URL);
  await page.getByLabel("Access token").fill("mock-token");
  await page.getByRole("button", { name: "Connect Canvas" }).click();

  await page.getByText(/Connected to Mock Student/).waitFor();
  await page.getByText("Canvas connected").waitFor();
  ok(await page.getByText(/Token expires/).isVisible(), "token expiry is shown");
  await page.screenshot({ path: ".screenshots/canvas-settings.png", fullPage: true });

  console.log("Default import keeps only actionable work");
  await page.getByRole("button", { name: "Import now" }).click();
  await page.getByText(/Synced 2 courses and 1 assignment\./).waitFor();
  ok(true, "imported only the open upcoming assignment");

  await page.goto(`${BASE}/assignments`);
  await page.getByText("Lab report: osmosis").waitFor();
  {
    const labRow = page.locator("li").filter({ hasText: "Lab report: osmosis" });
    await labRow.locator("summary").click();
    ok(
      await labRow.getByText("Write a full lab report about osmosis.").isVisible(),
      "assignment description is imported as readable text",
    );
    ok(
      await labRow.getByText("Include your hypothesis").isVisible(),
      "description lists stay readable",
    );
    ok(
      (await page.getByText(/alert\("xss"\)/).count()) === 0,
      "unsafe script content from descriptions is stripped",
    );
  }
  ok((await page.getByText("Cell quiz").count()) === 0, "completed work is hidden by default");
  ok((await page.getByText("Unit 9 final project").count()) === 0, "far-future work is skipped");
  ok((await page.getByText("Old missing worksheet").count()) === 0, "stale missing work is skipped");
  ok((await page.getByText("Old completed essay").count()) === 0, "old completions are skipped");
  ok((await page.getByText("Read chapter 5").count()) === 0, "no-due-date work is skipped by default");
  ok(
    (await page.getByText("Hidden draft assignment").count()) === 0,
    "unpublished work is skipped",
  );
  ok(
    (await page.locator(`a[href^="${CANVAS_URL}/courses/"]`).count()) >= 1,
    "kept assignments link back to Canvas",
  );
  await page.screenshot({ path: ".screenshots/canvas-assignments.png", fullPage: true });

  console.log("Wider filters bring in more work");
  await importWithFilters({ days: 120, noDueDate: true, completed: true });
  await page.getByText(/Synced 2 courses and 4 assignments\./).waitFor();
  await page.goto(`${BASE}/assignments`);
  await page.getByText("Unit 9 final project").waitFor();
  ok(await page.getByText("Cell quiz").isVisible(), "completed work is included when asked");
  ok(await page.getByText("Read chapter 5").isVisible(), "no-due-date work is included when asked");
  ok(
    (await page.getByText("Old missing worksheet").count()) === 0,
    "past-due work beyond the grace window still stays out",
  );
  {
    const cellRow = page.locator("li").filter({ hasText: "Cell quiz" });
    ok(await cellRow.getByText("18/20").isVisible(), "assignment grade and points are shown");
    await cellRow.locator("summary").click();
    ok(
      await cellRow.getByText("Nice work on mitosis!").isVisible(),
      "teacher submission comments are shown",
    );
    ok(await cellRow.getByText("Ms. Rivera").first().isVisible(), "comment author is shown");
    ok(
      await cellRow.getByText("Short quiz on cell structure.").isVisible(),
      "graded assignment description is shown",
    );
  }

  console.log("Course grades");
  await page.goto(`${BASE}/courses`);
  await page.getByText("Biology 101").waitFor();
  ok(await page.getByText("Grade A · 94.5%").isVisible(), "letter grade and score are shown");
  ok(await page.getByText("Grade 87.3%").isVisible(), "score-only grade is shown");
  await page.locator('a[href^="/courses/"]').filter({ hasText: "Biology 101" }).click();
  await page.getByText("Canvas grade A · 94.5%").waitFor();
  ok(true, "course page shows the Canvas grade");

  console.log("Narrowing filters cleans up old imports");
  await importWithFilters({ days: 30, noDueDate: false, completed: false });
  await page.getByText(/Synced 2 courses and 1 assignment\. Removed 3 old Canvas items\./).waitFor();
  await page.goto(`${BASE}/assignments`);
  await page.getByText("Lab report: osmosis").waitFor();
  ok((await page.getByText("Unit 9 final project").count()) === 0, "removed far-future item");
  ok((await page.getByText("Read chapter 5").count()) === 0, "removed no-due-date item");
  ok((await page.getByText("Cell quiz").count()) === 0, "removed completed item");

  console.log("Re-import updates instead of duplicating");
  await page.goto(`${BASE}/settings`);
  await page.getByRole("button", { name: "Import now" }).click();
  await page.getByText(/Synced 2 courses and 1 assignment\./).waitFor();
  await page.goto(`${BASE}/assignments`);
  await page.getByText("Lab report: osmosis").waitFor();
  ok(
    (await page.getByText("Lab report: osmosis").count()) === 1,
    "second import updates the existing assignment",
  );

  console.log("Courses page");
  await page.goto(`${BASE}/courses`);
  await page.getByText("Biology 101").waitFor();
  ok(await page.getByText("World History").isVisible(), "both courses imported once through pagination");

  console.log("Disconnect");
  await page.goto(`${BASE}/settings`);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Disconnect" }).click();
  await page.getByText(/Canvas disconnected/).waitFor();
  await page.getByRole("heading", { name: "Connect Canvas" }).waitFor();
  ok(true, "disconnect removes the connection");

  await page.goto(`${BASE}/assignments`);
  await page.getByText("Lab report: osmosis").waitFor();
  ok(true, "imported work stays after disconnecting");

  console.log("\nAll Canvas checks passed. User:", email);
} finally {
  mock.kill();
  await browser.close();
}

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
  ok(true, "token verified and saved");

  console.log("Import courses and assignments");
  await page.getByRole("button", { name: "Import now" }).click();
  await page.getByText(/Synced 2 courses and 3 assignments/).waitFor();
  ok(true, "import reports 2 courses and 3 assignments");
  await page.screenshot({ path: ".screenshots/canvas-settings.png", fullPage: true });

  console.log("Assignments page");
  await page.goto(`${BASE}/assignments`);
  await page.getByText("Lab report: osmosis").waitFor();
  ok(await page.getByText("Cell quiz").isVisible(), "submitted Canvas work is imported");
  ok(await page.getByText("Read chapter 5").isVisible(), "assignment without a due date is imported");
  ok((await page.getByText("Hidden draft assignment").count()) === 0, "unpublished assignment is skipped");
  ok(
    (await page.locator(`a[href^="${CANVAS_URL}/courses/"]`).count()) >= 3,
    "assignment titles link back to Canvas",
  );
  await page.screenshot({ path: ".screenshots/canvas-assignments.png", fullPage: true });

  console.log("Courses page");
  await page.goto(`${BASE}/courses`);
  await page.getByText("Biology 101").waitFor();
  ok(await page.getByText("World History").isVisible(), "both courses imported once through pagination");

  console.log("Re-import must update, not duplicate");
  await page.goto(`${BASE}/settings`);
  await page.getByRole("button", { name: "Import now" }).click();
  await page.getByText(/Synced 2 courses and 3 assignments/).waitFor();
  await page.goto(`${BASE}/assignments`);
  await page.getByText("Lab report: osmosis").waitFor();
  ok(
    (await page.getByText("Lab report: osmosis").count()) === 1,
    "second import updates the existing assignment",
  );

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

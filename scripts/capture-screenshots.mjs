/**
 * Capture the screenshots used in README.md from a running dev server.
 *
 *   npm run dev            # in one terminal
 *   npm run screenshots    # in another
 *
 * Runs against the demo adapter, so the images show the sample workspace that
 * ships with the app. Nothing here is a mock-up: each file is a real browser
 * render of the running application.
 */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const base = process.env.SCREENSHOT_BASE_URL ?? "http://127.0.0.1:3000";
const outDir = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  colorScheme: "dark",
});
const page = await context.newPage();
const problems = [];
page.on("console", (message) => {
  if (message.type() === "error") problems.push(`console: ${message.text().slice(0, 200)}`);
});
page.on("pageerror", (error) => problems.push(`pageerror: ${String(error).slice(0, 200)}`));

async function shot(path, name, options = {}) {
  await page.goto(base + path, { waitUntil: "load" });
  // The public pages mount an analytics beacon, so `networkidle` can wait forever.
  await page.locator("main").waitFor({ state: "visible" });
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(outDir, `${name}.png`), fullPage: options.fullPage ?? false });
  console.log(`captured ${name}.png  <- ${path}`);
}

await shot("/", "home");
await shot("/explore", "explore");
await shot("/u/demo", "portfolio");

// Sign in to the demo workspace through the real sign-in form.
await page.goto(`${base}/login`, { waitUntil: "load" });
await page.getByRole("button", { name: /open the demo workspace/i }).click();
await page.waitForURL(/\/dashboard/);
await page.waitForTimeout(600);
await page.screenshot({ path: join(outDir, "dashboard.png") });
console.log("captured dashboard.png  <- /dashboard (demo session)");

await shot("/dashboard/resume", "resume");

await browser.close();

if (problems.length > 0) {
  console.error(`\n${problems.length} browser problem(s) during capture:`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exitCode = 1;
} else {
  console.log("\nNo console errors or page errors during capture.");
}

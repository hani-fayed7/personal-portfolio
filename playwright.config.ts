import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

// Local runs read the test settings from .env.test (created by `npm run setup`).
// CI sets the same variables directly in the workflow.
if (existsSync(".env.test")) process.loadEnvFile(".env.test");
// Tests use fake CV and photo files, never the real ones.
if (!process.env.SEED_ASSETS_DIR) process.env.SEED_ASSETS_DIR = resolve("tests/data/seed-assets");

const port = Number(process.env.TEST_PORT ?? 3100);
const baseURL = process.env.BASE_URL ?? `http://localhost:${port}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./tests/specs",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  // results-reporter sends the run to the site only when TEST_RESULTS_URL is set.
  reporter: [["list"], ["html", { open: "never" }], ["./tests/support/results-reporter.ts"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    {
      // After the browser projects: changes content, one test at a time, so the
      // public-page tests above never see half-made test content.
      name: "admin-edits",
      testDir: "./tests/specs-admin",
      fullyParallel: false,
      workers: 1,
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["chromium", "firefox", "webkit"],
    },
    {
      // Last: a password reset signs out every session the other projects use.
      name: "password-reset",
      testDir: "./tests/specs-last",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["admin-edits"],
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "node scripts/test-server.mjs",
        url: baseURL,
        reuseExistingServer: !isCI,
        timeout: 360_000,
        env: { ...(process.env as Record<string, string>), PORT: String(port) },
      },
});

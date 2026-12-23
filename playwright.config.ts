import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Local runs read the test settings from .env.test (created by `npm run setup`).
// CI sets the same variables directly in the workflow.
if (existsSync(".env.test")) process.loadEnvFile(".env.test");

const port = Number(process.env.TEST_PORT ?? 3100);
const baseURL = process.env.BASE_URL ?? `http://localhost:${port}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./tests/specs",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "setup", testDir: "./tests/setup", testMatch: /.*\.setup\.ts/ },
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, dependencies: ["setup"] },
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, dependencies: ["setup"] },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, dependencies: ["setup"] },
    {
      // Last: a password reset signs out every session the other projects use.
      name: "password-reset",
      testDir: "./tests/specs-last",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["chromium", "firefox", "webkit"],
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "npm run build && node scripts/start-standalone.mjs",
        url: baseURL,
        reuseExistingServer: !isCI,
        timeout: 240_000,
        env: { ...(process.env as Record<string, string>), PORT: String(port) },
      },
});

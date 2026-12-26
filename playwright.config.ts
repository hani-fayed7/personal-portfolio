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
// The same build again, started with a database address where nothing listens.
const downPort = port + 1;
const downURL = `http://localhost:${downPort}`;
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
    {
      // Without 3D: test browsers have no graphics card, so each 3D page would take every
      // processor core and slow the other tests down. The home page then shows its still version.
      name: "chromium",
      grepInvert: /@3d/,
      use: { ...devices["Desktop Chrome"], launchOptions: { args: ["--disable-3d-apis"] } },
    },
    {
      // The tests that need the 3D world: one at a time, and after the other browsers,
      // which would otherwise run out of time while the 3D takes every processor core.
      name: "chromium-3d",
      grep: /@3d/,
      fullyParallel: false,
      workers: 1,
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["chromium", "firefox", "webkit"],
    },
    { name: "firefox", grepInvert: /@3d/, use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", grepInvert: /@3d/, use: { ...devices["Desktop Safari"] } },
    {
      // After the browser projects: changes content, one test at a time, so the
      // public-page tests above never see half-made test content.
      name: "admin-edits",
      testDir: "./tests/specs-admin",
      fullyParallel: false,
      workers: 1,
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["chromium", "chromium-3d", "firefox", "webkit"],
    },
    {
      // The site with its database unreachable: cached pages, clear messages elsewhere.
      name: "database-down",
      testDir: "./tests/specs-db-down",
      use: { ...devices["Desktop Chrome"], baseURL: downURL },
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
    : [
        {
          command: "node scripts/test-server.mjs",
          url: baseURL,
          reuseExistingServer: !isCI,
          timeout: 360_000,
          env: { ...(process.env as Record<string, string>), PORT: String(port) },
        },
        {
          command: "node scripts/start-db-down.mjs",
          url: downURL,
          reuseExistingServer: !isCI,
          timeout: 420_000,
          env: {
            ...(process.env as Record<string, string>),
            PORT: String(downPort),
            WAIT_FOR_URL: baseURL,
            DATABASE_URL: "mysql://nobody:nothing@127.0.0.1:1/portfolio_test",
          },
        },
      ],
});

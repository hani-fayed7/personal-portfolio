import AxeBuilder from "@axe-core/playwright";
import type { APIRequestContext } from "@playwright/test";
import run from "../data/test-run.json";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { TestsSection } from "../pages/TestsSection";
import { TestRunsPage } from "../pages/admin/TestRunsPage";

// The Tests section shows the latest stored run exactly as it was: never a made-up pass.
const secret = process.env.TEST_RESULTS_SECRET ?? "";
async function store(request: APIRequestContext, body: object): Promise<string> {
  const response = await request.post("/api/test-runs", { data: body, headers: { Authorization: `Bearer ${secret}` } });
  expect(response.status()).toBe(201);
  return (await response.json()).id;
}
const passing = {
  ...run,
  environment: "ci",
  startedAt: "2026-12-24T12:00:00.000Z",
  passed: 3,
  failed: 0,
  commitSha: "519ba92",
  runUrl: "https://github.com/hani-fayed7/personal-portfolio/actions/runs/123",
  checks: run.checks.map((check) => ({ ...check, status: "passed", browsers: "Chromium, Firefox, WebKit" })),
};

test.describe("Tests section", () => {
  test("shows the latest run that passed, with where and when it ran, and its checks", async ({ request, page, adminPage }) => {
    await store(request, passing);
    try {
      const tests = new TestsSection(page);
      await new HomePage(page).goto();
      await expect(tests.result).toHaveText("Passed");
      await expect(tests.root).toContainText("3 checks passed, none failed.");
      await expect(tests.root).toContainText("24 Dec 2026, 12:00 UTC");
      await expect(tests.root).toContainText("on GitHub Actions");
      await expect(tests.root).toContainText("Chromium, Firefox and WebKit");
      await expect(tests.runLink).toHaveAttribute("href", passing.runUrl);
      await expect(tests.check("the contact form sends a message")).toContainText("Passed");
    } finally {
      await new TestRunsPage(adminPage).deleteRun("24 Dec 2026, 12:00 UTC");
    }
  });

  test("shows a failing run as failed, with the failure first", async ({ request, page, adminPage }) => {
    await store(request, { ...run, startedAt: "2026-12-24T13:00:00.000Z" });
    try {
      const tests = new TestsSection(page);
      await new HomePage(page).goto();
      await expect(tests.result).toHaveText("Failed");
      await expect(tests.root).toContainText("2 checks passed, 1 failed.");
      await expect(tests.root).toContainText("on a local computer");
      await expect(tests.checks.first()).toContainText("a project page opens from the list");
      await expect(tests.checks.first()).toContainText("Failed in WebKit");
      await expect(tests.runLink).toHaveCount(0);
    } finally {
      await new TestRunsPage(adminPage).deleteRun("24 Dec 2026, 13:00 UTC");
    }
  });

  test("a run with a failure has no detectable accessibility problems, in both themes", async ({ request, page, adminPage }) => {
    await store(request, { ...run, startedAt: "2026-12-24T16:00:00.000Z" });
    try {
      for (const theme of ["light", "dark"] as const) {
        await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
        await page.goto("/");
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        const results = await new AxeBuilder({ page })
          .include("section#tests")
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(results.violations, `${theme} theme`).toEqual([]);
      }
    } finally {
      await new TestRunsPage(adminPage).deleteRun("24 Dec 2026, 16:00 UTC");
    }
  });

  test("says plainly when no results have been published", async ({ page }) => {
    const tests = new TestsSection(page);
    await new HomePage(page).goto();
    await expect(tests.root).toContainText("No test results have been published yet.");
    await expect(tests.result).toHaveCount(0);
  });

  test("a run can be deleted from the dashboard, and the site no longer shows it", async ({ request, adminPage, page }) => {
    await store(request, { ...passing, startedAt: "2026-12-24T14:00:00.000Z" });
    const runs = new TestRunsPage(adminPage);
    await runs.goto();
    await expect(runs.row("24 Dec 2026, 14:00 UTC")).toContainText("Passed");

    await runs.deleteRun("24 Dec 2026, 14:00 UTC");
    await expect(runs.row("24 Dec 2026, 14:00 UTC")).toHaveCount(0);
    await new HomePage(page).goto();
    await expect(new TestsSection(page).root).toContainText("No test results have been published yet.");
  });
});

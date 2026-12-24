import type { APIRequestContext } from "@playwright/test";
import run from "../data/test-run.json";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";
import { TestRunsPage } from "../pages/admin/TestRunsPage";
import { TestsSection } from "../pages/TestsSection";

// When the Tests section scrolls into view, its check marks tick through in order, then the
// run's result appears. It always ends on the stored results; reduced motion shows them at once.
const secret = process.env.TEST_RESULTS_SECRET ?? "";
async function store(request: APIRequestContext, startedAt: string) {
  const response = await request.post("/api/test-runs", { data: { ...run, startedAt }, headers: { Authorization: `Bearer ${secret}` } });
  expect(response.status()).toBe(201);
}
const opacities = (tests: TestsSection) => tests.marks.evaluateAll((marks) => marks.map((mark) => getComputedStyle(mark).opacity));

test.describe("Tests section animation", () => {
  test("the checks tick through in order as the section comes into view, ending on the stored results", async ({ request, page, adminPage }) => {
    await store(request, "2026-12-24T17:00:00.000Z");
    try {
      await new Opening(page).markSeen();
      const tests = new TestsSection(page);
      await new HomePage(page).goto();
      // Below the fold, the marks wait.
      await expect(tests.root).toHaveAttribute("data-reveal", "ready");
      expect(await opacities(tests)).toEqual(["0", "0", "0"]);

      await tests.root.scrollIntoViewIfNeeded();
      await expect(tests.root).toHaveAttribute("data-reveal", "on");
      // In order: the first mark is in before the last.
      await expect.poll(async () => (await opacities(tests))[0]).toBe("1");
      await expect.poll(() => opacities(tests)).toEqual(["1", "1", "1"]);
      await expect(tests.result).toHaveText("Failed");
      await expect(tests.result).toHaveCSS("opacity", "1");
      expect(await tests.checks.evaluateAll((items) => items.map((item) => item.getAttribute("data-check-status")))).toEqual(["failed", "passed", "passed"]);
    } finally {
      await new TestRunsPage(adminPage).deleteRun("24 Dec 2026, 17:00 UTC");
    }
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("the stored results show at once", async ({ request, page, adminPage }) => {
      await store(request, "2026-12-24T18:00:00.000Z");
      try {
        const tests = new TestsSection(page);
        await new HomePage(page).goto();
        await expect(tests.result).toHaveText("Failed");
        await expect(tests.root).not.toHaveAttribute("data-reveal", /./);
        expect(await opacities(tests)).toEqual(["1", "1", "1"]);
      } finally {
        await new TestRunsPage(adminPage).deleteRun("24 Dec 2026, 18:00 UTC");
      }
    });
  });
});

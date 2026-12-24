import run from "../data/test-run.json";
import { expect, test } from "../fixtures";
import { TestRunsPage } from "../pages/admin/TestRunsPage";
import { testRunChecks } from "../support/database";

// The endpoint the Playwright reporter posts each run to. It is the only way results get
// onto the site, so it must accept only the real secret and only a well-formed run.
test.describe("Test results endpoint", () => {
  const secret = process.env.TEST_RESULTS_SECRET ?? "";
  const send = (request: import("@playwright/test").APIRequestContext, body: unknown, authorization?: string) =>
    request.post("/api/test-runs", {
      data: body,
      headers: authorization === undefined ? {} : { Authorization: authorization },
    });

  test("refuses a request without the secret, or with a wrong one", async ({ request }) => {
    expect((await send(request, run)).status()).toBe(401);
    expect((await send(request, run, "Bearer not-the-secret")).status()).toBe(401);
    expect((await send(request, run, secret)).status()).toBe(401);
  });

  test("refuses a run that doesn't add up", async ({ request }) => {
    const response = await send(request, { ...run, passed: 3 }, `Bearer ${secret}`);
    expect(response.status()).toBe(400);
    expect((await response.json()).error).toContain("passed");
    expect((await send(request, "not json", `Bearer ${secret}`)).status()).toBe(400);
  });

  test("refuses a body that is far too large", async ({ request }) => {
    const checks = Array.from({ length: 1900 }, (_, index) => ({ ...run.checks[0], title: `${"x".repeat(280)} ${index}` }));
    const response = await send(request, { ...run, passed: 1900, failed: 0, checks }, `Bearer ${secret}`);
    expect(response.status()).toBe(413);
  });

  test("stores a real run, with its status worked out from the results", async ({ request, adminPage }) => {
    const response = await send(request, { ...run, status: "passed" }, `Bearer ${secret}`);
    expect(response.status()).toBe(201);
    const { id } = await response.json();
    try {
      expect(await testRunChecks(id)).toEqual(run.checks.map(({ title, status }) => ({ title, status })));
      await adminPage.goto("/admin/test-runs");
      await expect(adminPage.getByRole("main").getByRole("row").nth(1)).toContainText("Failed");
    } finally {
      await new TestRunsPage(adminPage).deleteRun("24 Dec 2026, 10:00 UTC");
    }
  });
});

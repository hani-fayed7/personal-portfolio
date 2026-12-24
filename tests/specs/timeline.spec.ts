import { expect, test, type Page } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";

const lineScales = (page: Page) =>
  page.locator("[data-timeline-line]").evaluateAll((lines) =>
    lines.map((line) => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(line).transform);
      return Math.round(matrix.d * 100) / 100;
    }),
  );
const reached = (page: Page) =>
  page.locator("[data-job-marker]").evaluateAll((markers) => markers.map((marker) => marker.getAttribute("data-reached") === "true"));

test.describe("Experience timeline", () => {
  test.beforeEach(async ({ page }) => {
    await new Opening(page).markSeen();
  });

  test("the line draws down as you scroll, reaching each job in order", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState("networkidle");
    expect((await reached(page)).some(Boolean)).toBe(false);

    await home.jobs().first().scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 200);
    await expect.poll(async () => (await reached(page))[0]).toBe(true);
    expect((await reached(page)).at(-1)).toBe(false);

    await home.section("skills").scrollIntoViewIfNeeded();
    await expect.poll(() => reached(page)).toEqual([true, true, true, true, true]);
    await expect.poll(async () => (await lineScales(page)).every((scale) => scale === 1)).toBe(true);
  });

  test("job details are readable before the line reaches them", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    const lastJob = home.jobs().last();

    await expect(lastJob).toBeVisible();
    expect(await lastJob.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("the timeline is shown complete", async ({ page }) => {
      await new HomePage(page).goto();
      await page.waitForLoadState("networkidle");

      await expect.poll(() => reached(page)).toEqual([true, true, true, true, true]);
      expect((await lineScales(page)).every((scale) => scale === 1)).toBe(true);
    });
  });
});

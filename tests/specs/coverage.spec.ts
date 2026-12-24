import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";

const coverage = (page: import("@playwright/test").Page) =>
  page.locator("[data-coverage-bar]").evaluate((bar) => new DOMMatrixReadOnly(getComputedStyle(bar).transform).a);

test.describe("Coverage bar", () => {
  test("fills from 0% at the top to 100% at the bottom of the page", async ({ page }) => {
    await new Opening(page).markSeen();
    await new HomePage(page).goto();
    await page.waitForLoadState("networkidle");
    expect(await coverage(page)).toBeLessThan(0.05);
    await expect(page.locator("[data-coverage-label]")).toHaveText("Coverage 0%");

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
    await expect.poll(() => coverage(page)).toBeGreaterThan(0.3);
    expect(await coverage(page)).toBeLessThan(0.7);

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => coverage(page)).toBeCloseTo(1, 2);
    await expect(page.locator("[data-coverage-label]")).toHaveText("Coverage 100%");
  });

  test("is decorative: hidden from screen readers", async ({ page }) => {
    await new HomePage(page).goto();
    await expect(page.locator("[data-coverage-bar]").locator("xpath=..")).toHaveAttribute("aria-hidden", "true");
  });
});

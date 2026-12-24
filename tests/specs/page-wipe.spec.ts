import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";
import { recordViewTransitionAnimations } from "../support/view-transitions";

test.describe("Wipe between pages", () => {
  test.beforeEach(async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "View Transitions are measured in Chromium");
    await new Opening(page).markSeen();
  });

  test("going to another page wipes the new page in", async ({ page }) => {
    const animations = await recordViewTransitionAnimations(page);
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState("networkidle");

    await home.header.navLink("Contact").click();

    await expect(page).toHaveURL(/\/contact$/);
    await expect.poll(async () => (await animations()).filter((a) => a.name === "wipe-in" && a.duration > 0).length).toBeGreaterThan(0);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("the new page simply appears", async ({ page }) => {
      const animations = await recordViewTransitionAnimations(page);
      const home = new HomePage(page);
      await home.goto();
      await page.waitForLoadState("networkidle");

      await home.header.navLink("Contact").click();

      await expect(page).toHaveURL(/\/contact$/);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect((await animations()).filter((a) => a.duration > 0)).toEqual([]);
    });
  });
});

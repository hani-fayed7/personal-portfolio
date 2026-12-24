import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";

test.describe("Home opening", () => {
  test("on a first visit, outlines check the role, name, intro and buttons, then fade", async ({ page }) => {
    const opening = new Opening(page);
    await new HomePage(page).goto();

    await expect(opening.outlines).toHaveCount(4);
    await expect(opening.checks).toHaveCount(4);
    // Decorative: the whole layer is hidden from screen readers.
    await expect(opening.outlines.first().locator("xpath=ancestor::*[@aria-hidden='true']")).toHaveCount(1);
    await expect(opening.outlines).toHaveCount(0, { timeout: 6000 });
  });

  test("never blocks the buttons while it plays", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();

    await home.viewProjects.click();

    await expect(page).toHaveURL(/#projects$/);
  });

  test("plays only once: a repeat visit shows the page straight away", async ({ page }) => {
    const opening = new Opening(page);
    await opening.markSeen();
    await new HomePage(page).goto();
    await page.waitForTimeout(800);

    await expect(opening.outlines).toHaveCount(0);
  });

  test("with reduced motion there is no sequence", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const opening = new Opening(page);
    await new HomePage(page).goto();
    await page.waitForTimeout(800);

    await expect(opening.outlines).toHaveCount(0);
  });
});

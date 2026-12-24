import type { Locator } from "@playwright/test";
import { expect, test, type Page } from "../fixtures";
import { CertificationsCarousel } from "../pages/CertificationsCarousel";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";

const featured = (page: Page) => page.locator("article[data-tilt]").first();
const transform = (element: Locator) => element.evaluate((node) => getComputedStyle(node).transform);

/** Moves the mouse onto the element, near its top-left corner. */
async function hoverCorner(page: Page, element: Locator) {
  await element.scrollIntoViewIfNeeded();
  const box = (await element.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await page.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.2, { steps: 4 });
}

test.describe("Tilting cards", () => {
  test.beforeEach(async ({ page }) => {
    await new Opening(page).markSeen();
    await new HomePage(page).goto();
  });

  test("the featured project tilts toward the mouse and settles when it leaves", async ({ page }) => {
    const panel = featured(page);
    await hoverCorner(page, panel);
    await expect.poll(() => transform(panel)).not.toBe("none");

    await page.mouse.move(5, 5);
    await expect.poll(() => transform(panel)).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  });

  test("a certification card tilts toward the mouse", async ({ page }) => {
    const card = new CertificationsCarousel(page).slides.first();
    await hoverCorner(page, card);
    await expect.poll(() => transform(card)).not.toBe("none");
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("cards stay flat", async ({ page }) => {
      const panel = featured(page);
      await hoverCorner(page, panel);
      await page.waitForTimeout(300);
      expect(await transform(panel)).toBe("none");
    });
  });

  test.describe("on a touch screen", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("cards stay flat", async ({ page, browserName }) => {
      test.skip(browserName === "firefox", "Firefox has no mobile emulation");
      const panel = featured(page);
      await panel.scrollIntoViewIfNeeded();
      await panel.tap({ position: { x: 20, y: 20 } });
      await page.waitForTimeout(300);
      expect(await transform(panel)).toBe("none");
    });
  });
});

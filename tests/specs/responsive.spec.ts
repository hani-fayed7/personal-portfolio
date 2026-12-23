import { expect, test } from "../fixtures";

const pages = ["/", "/projects/saucedemo-test-automation", "/projects/we-rescue-robot", "/contact"];

test.describe("Small phones (360 px wide)", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const path of pages) {
    test(`${path} fits the screen without sideways scrolling`, async ({ page }) => {
      await page.goto(path);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

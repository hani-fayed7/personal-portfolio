import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";

const pages = ["/", "/fly", "/fly/projects/saucedemo-test-automation", "/fly/projects/we-rescue-robot", "/fly/contact"];
const sizes = [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1366, height: 650 },
  { width: 1440, height: 900 },
];

for (const viewport of sizes) {
  test.describe(`${viewport.width} by ${viewport.height}`, () => {
    test.use({ viewport });
    for (const path of pages) {
      test(`${path} fits the screen without sideways scrolling`, async ({ page }) => {
        await page.goto(path);
        expect(await new HomePage(page).sidewaysScroll()).toBeLessThanOrEqual(0);
      });
    }
  });
}

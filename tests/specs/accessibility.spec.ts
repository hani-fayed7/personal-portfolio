import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../fixtures";

const pages = [
  { name: "home page", path: "/" },
  { name: "admin login", path: "/admin/login" },
  { name: "forgot password", path: "/admin/forgot-password" },
];

test.describe("Accessibility (WCAG 2.2 A and AA)", () => {
  for (const { name, path } of pages) {
    test(`the ${name} has no detectable violations`, async ({ page }) => {
      await page.goto(path);

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();

      expect(results.violations).toEqual([]);
    });
  }
});

import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";

// The decorative parts (the 3D window, the magnifier pointer) are loaded as separate
// files after the page. If one of them can't be downloaded, the page itself must stay.
test.describe("When a decorative part fails to load", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the page still shows its content, without the decoration", async ({ page }) => {
    await new Opening(page).markSeen();
    // Block only the script files that contain the decorative parts.
    await page.route("**/_next/static/chunks/**", async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      if (body.includes("data-magnifier-ring") || body.includes("WebGLRenderer")) return route.abort();
      return route.fulfill({ response, body });
    });
    const home = new HomePage(page);
    await home.goto();
    await page.waitForTimeout(2500);

    await expect(home.name).toBeVisible();
    await expect(home.sectionHeading("projects")).toHaveText("Projects");
    await expect(page.getByText("This page couldn't load")).toHaveCount(0);
    await expect(page.locator("canvas[data-magnifier-ring]")).toHaveCount(0);
  });
});

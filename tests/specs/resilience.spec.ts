import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";

// The decorative parts (the 3D world and the magnifier pointer) are loaded as separate files
// after the page. If one of them can't be downloaded, the page itself must stay.
test("when the 3D and the magnifier can't be downloaded, the still page shows instead", async ({ page }) => {
  let blocked = 0;
  // Block only the script files that contain the decorative parts.
  await page.route("**/_next/static/chunks/**", async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (!body.includes("data-magnifier-ring") && !body.includes("WebGLRenderer")) return route.fulfill({ response, body });
    blocked += 1;
    return route.abort();
  });
  const home = new HomePage(page);
  await home.goto();

  await expect(home.root).toHaveAttribute("data-view", "still");
  expect(blocked).toBeGreaterThan(1);
  await expect(home.name).toBeVisible();
  await expect(home.heading("projects")).toBeVisible();
  await expect(page.getByText("This page couldn't load")).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(0);
  // Files that are still on their way when the test ends don't matter.
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

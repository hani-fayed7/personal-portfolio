import site from "../data/site.json";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";

test.describe("Navigation", () => {
  for (const item of site.nav) {
    test(`"${item.label}" goes to its section`, async ({ page }) => {
      const home = new HomePage(page);
      await home.goto();

      await home.header.navLink(item.label).click();

      await expect(page).toHaveURL(new RegExp(`#${item.section}$`));
      await expect(home.sectionHeading(item.section)).toHaveText(item.heading);
      await expect(home.sectionHeading(item.section)).toBeInViewport();
    });
  }

  test("the header shows HF, hides while scrolling down and returns when scrolling up", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await expect(home.header.homeLink).toHaveText(new RegExp(`^${site.logoText}`));

    await page.waitForLoadState("networkidle");
    await page.mouse.wheel(0, 1500);
    await expect(home.header.root).not.toBeInViewport();

    await page.mouse.wheel(0, -200);
    await expect(home.header.root).toBeInViewport();
    await expect(home.header.navLink("Projects")).toBeInViewport();
  });

  test("the header comes back when a keyboard user tabs into it", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "Safari doesn't Tab to links by default");
    const home = new HomePage(page);
    await home.goto();
    await page.waitForLoadState("networkidle");
    await page.mouse.wheel(0, 1500);
    await expect(home.header.root).not.toBeInViewport();

    await home.header.homeLink.focus();

    await expect(home.header.root).toBeInViewport();
  });

  test('"Contact" opens the contact page', async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();

    await home.header.navLink("Contact").click();

    await expect(page).toHaveURL(/\/contact$/);
  });

  test("the skip link moves focus to the main content", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "Safari doesn't Tab to links by default");
    const home = new HomePage(page);
    await home.goto();

    await page.keyboard.press("Tab");
    await expect(home.header.skipLink).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/#main$/);
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 360, height: 740 } });

    test("the menu opens and closes", async ({ page }) => {
      const home = new HomePage(page);
      await home.goto();
      await expect(home.header.navLink("Projects")).toBeHidden();

      await home.header.menuButton.click();
      await expect(home.header.menuButton).toHaveAttribute("aria-expanded", "true");
      await expect(home.header.navLink("Projects")).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(home.header.menuButton).toHaveAttribute("aria-expanded", "false");
      await expect(home.header.navLink("Projects")).toBeHidden();
      await expect(home.header.menuButton).toBeFocused();
    });

    test("choosing a link closes the menu", async ({ page }) => {
      const home = new HomePage(page);
      await home.goto();

      await home.header.menuButton.click();
      await home.header.navLink("Skills").click();

      await expect(page).toHaveURL(/#skills$/);
      await expect(home.header.menuButton).toHaveAttribute("aria-expanded", "false");
    });
  });
});

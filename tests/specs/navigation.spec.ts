import site from "../data/site.json";
import { expect, test } from "../fixtures";
import { ContactPage } from "../pages/ContactPage";
import { HomePage } from "../pages/HomePage";
import { ProjectPage } from "../pages/ProjectPage";

// The same header is on every page. Moving along the journey is checked in journey.spec.ts.
test.describe("Navigation", () => {
  test("every page has the same menu, logo and contact button", async ({ page }) => {
    const { header } = new HomePage(page);
    for (const path of ["/fly", "/fly/contact", `/fly/projects/${site.projects[0].slug}`]) {
      await page.goto(path);
      await expect(header.homeLink).toHaveText(new RegExp(`^${site.logoText}`));
      await expect(header.nav.getByRole("link")).toHaveText(site.nav.map((item) => item.label));
      await expect(header.contact).toHaveAttribute("href", "/fly/contact");
      await expect(header.themeButton).toBeVisible();
    }
  });

  for (const item of site.nav) {
    test(`from another page, "${item.label}" opens the home page at that stop`, async ({ page }) => {
      const home = new HomePage(page);
      await new ContactPage(page).goto();
      await home.header.navLink(item.label).click();
      await expect(page).toHaveURL(new RegExp(`/fly#${item.section}$`));
      await expect(home.heading(item.section)).toHaveText(item.heading);
      await expect(home.heading(item.section)).toBeInViewport();
    });
  }

  test('"Contact me" in the header opens the contact page from a project', async ({ page }) => {
    await new ProjectPage(page).goto(site.projects[0].slug);
    await new HomePage(page).header.contact.click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(new ContactPage(page).heading).toBeVisible();
  });

  test("the logo leads back to the start", async ({ page }) => {
    const home = new HomePage(page);
    await new ContactPage(page).goto();
    await home.header.homeLink.click();
    await expect(page).toHaveURL(/:\d+\/fly$/);
    await expect(home.opening).toBeInViewport();
  });

  test("the skip link moves focus to the main content", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "Safari doesn't Tab to links by default");
    const home = new HomePage(page);
    await home.goto();
    await page.keyboard.press("Tab");
    await expect(home.header.skipLink).toBeFocused();
    await expect(home.header.skipLink).toHaveCSS("opacity", "1");
    await expect(home.header.skipLink).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 360, height: 740 } });

    test("the menu opens and closes", async ({ page }) => {
      const { header } = new HomePage(page);
      await new ContactPage(page).goto();
      await expect(header.navLink("Projects")).toBeHidden();

      await header.menuButton.click();
      await expect(header.menuButton).toHaveAttribute("aria-expanded", "true");
      await expect(header.navLink("Projects")).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(header.menuButton).toHaveAttribute("aria-expanded", "false");
      await expect(header.navLink("Projects")).toBeHidden();
      await expect(header.menuButton).toBeFocused();
    });

    test("choosing a link closes the menu", async ({ page }) => {
      const home = new HomePage(page);
      await home.goto();
      await home.header.menuButton.click();
      await home.header.navLink("Skills").click();
      await expect(page).toHaveURL(/#skills$/);
      await expect(home.header.menuButton).toHaveAttribute("aria-expanded", "false");
      await expect(home.header.navLink("Skills")).toBeHidden();
    });
  });
});

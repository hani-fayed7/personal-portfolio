import AxeBuilder from "@axe-core/playwright";
import { cvContent } from "@/db/seed/cv-content";
import site from "../data/site.json";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";

// The journey in motion. The tag sends these to the chromium-3d project (see playwright.config.ts).
test.describe("The journey in 3D", { tag: "@3d" }, () => {
  // A small window: the 3D is drawn without a graphics card here.
  test.use({ viewport: { width: 1000, height: 640 } });

  let home: HomePage;
  test.beforeEach(({ page }) => {
    test.slow();
    home = new HomePage(page);
  });

  test("the world appears behind the text, hidden from screen readers", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await home.goto();
    await home.ready();
    await expect(home.scene).toHaveCount(1);
    await expect(home.scene).toHaveAttribute("aria-hidden", "true");
    // The heading stays for screen readers while the 3D letters take its place.
    await expect(page.getByRole("heading", { level: 1, name: site.name })).toHaveCount(1);
    await expect(home.name).toHaveCSS("opacity", "0");
    // The portrait is drawn in 3D; its description is in the text.
    await expect(home.section("about").getByRole("img")).toHaveAccessibleName(cvContent.site.portraitAlt);
    expect(errors).toEqual([]);
  });

  for (const item of site.nav) {
    test(`"${item.label}" in the menu goes to its stop`, async ({ page }) => {
      await home.goto();
      await home.ready();
      await home.header.navLink(item.label).click();
      await expect(home.heading(item.section)).toBeInViewport();
      await expect(home.heading(item.section)).toHaveText(item.heading);
      await expect(home.heading(item.section)).toBeFocused();
      await expect(home.header.current).toHaveText(item.label, { timeout: 15_000 });
      await expect(page).toHaveURL(new RegExp(`/fly#${item.section}$`));
    });
  }

  test("a link such as /#projects opens at that stop", async () => {
    await home.goto("#projects");
    await home.ready();
    await expect(home.heading("projects")).toBeInViewport();
    await expect(home.header.current).toHaveText("Projects", { timeout: 15_000 });
  });

  test("the bug runs away until the last stop, where it can be caught", async () => {
    await home.goto();
    await home.ready();
    await expect(home.bug).toBeVisible({ timeout: 15_000 });
    // It runs along the line, so a click can miss it.
    await expect(async () => {
      await home.bug.click({ force: true, timeout: 1000 });
      await expect(home.bugNote).toHaveText("It got away. Keep scrolling.", { timeout: 1000 });
    }).toPass({ timeout: 15_000 });

    await home.header.contact.click();
    await expect(home.heading("contact")).toBeInViewport();
    await expect(async () => {
      await home.bug.dispatchEvent("click", {}, { timeout: 500 });
      await expect(home.heading("contact")).toHaveText("You caught it", { timeout: 500 });
    }).toPass({ timeout: 25_000 });
  });

  test("pressing a tool in the 3D wall says where it was used", async () => {
    await home.goto("#skills");
    await home.ready();
    await expect(home.objects).toHaveCount(Object.keys(site.skillLinks).length, { timeout: 15_000 });
    await home.objects.first().click();
    await expect(home.skillUse).toContainText("Python: Xpertbot, W.E R.E.S.C.U.E Robot.");
  });

  for (const theme of ["light", "dark"] as const) {
    test(`has no detectable accessibility violations in the ${theme} theme`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
      await home.goto();
      await home.ready();
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(results.violations).toEqual([]);
    });
  }

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    test(`fits a screen ${viewport.width} pixels wide`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await home.goto();
      await home.ready();
      expect(await home.sidewaysScroll()).toBeLessThanOrEqual(0);
    });
  }

  test("losing the graphics card turns it into the still page", async () => {
    await home.goto();
    await home.ready();
    await home.loseGraphics();
    await expect(home.root).toHaveAttribute("data-view", "still");
    await expect(home.scene).toHaveCount(0);
    await expect(home.name).toBeVisible();
    await expect(home.name).toHaveCSS("opacity", "1");
  });

  test("losing the graphics card further on keeps the stop, and the opening can still be read", async () => {
    await home.goto("#projects");
    await home.ready();
    await expect(home.header.current).toHaveText("Projects", { timeout: 15_000 });
    await expect(home.openingPanel).toHaveCSS("opacity", "0");
    await home.loseGraphics();
    await expect(home.root).toHaveAttribute("data-view", "still");
    await expect(home.heading("projects")).toBeInViewport();
    await expect(home.openingPanel).toHaveCSS("opacity", "1");
    await expect(home.openingPanel).toHaveCSS("pointer-events", "auto");
    await expect(home.header.current).toHaveCount(0);
  });

  test("the opening is there again after a visit to the contact page", async ({ page }) => {
    await home.goto("#contact");
    await home.ready();
    await expect(home.openingPanel).toHaveCSS("opacity", "0");
    await home.contactForm.click();
    await expect(page).toHaveURL(/\/contact$/);
    // Next keeps the home page, hidden. What it shows first on the way back must not be blank.
    await expect(page.locator("section#top [data-panel]")).toHaveCSS("opacity", "1");
    await home.header.homeLink.click();
    await expect(home.name).toBeInViewport();
    await home.ready();
    await expect(home.openingPanel).toHaveCSS("opacity", "1");
  });
});

test.describe("Skills and certificates", () => {
  // The same buttons with or without the 3D world, which has its own test above.
  test.use({ reducedMotion: "reduce" });

  test("pressing a tool says where it was used and links to its website", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto("#skills");
    // The still view appears once the page's code runs; pressing earlier would do nothing.
    await expect(home.root).toHaveAttribute("data-view", "still");
    for (const [name, url] of Object.entries(site.skillLinks)) {
      await home.skill(name).click();
      await expect(home.skill(name)).toHaveAttribute("aria-pressed", "true");
      await expect(home.section("skills").getByRole("link", { name: `${name}'s website` }), name).toHaveAttribute("href", url);
    }
    await home.skill("Playwright").click();
    await expect(home.skillUse).toContainText("Playwright: PixaTeq, SauceDemo Test Automation, Healthcare Company Careers Portal.");
    await home.skill(site.skillsWithoutLinks[0]).click();
    await expect(home.section("skills").getByRole("link")).toHaveCount(0);
    await home.skill(site.skillsWithoutLinks[0]).click();
    await expect(home.skillUse).toHaveText("Press a tool to see where I used it.");
  });
});

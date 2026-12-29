import projects from "../data/projects.json";
import { expect, test } from "../fixtures";
import { DetailSheet } from "../pages/DetailSheet";
import { HomePage } from "../pages/HomePage";

const title = "SauceDemo Test Automation";

// The sheet works the same over the 3D world and the still page. Most of it is checked on the
// still page, in every browser; what needs the 3D is tagged @3d.
test.describe("Opening a project or job", () => {
  test.use({ reducedMotion: "reduce" });
  let home: HomePage;
  let sheet: DetailSheet;

  test.beforeEach(async ({ page }) => {
    home = new HomePage(page);
    sheet = new DetailSheet(page);
    await home.goto();
    await expect(home.root).toHaveAttribute("data-view", "still");
  });

  test("a project opens over the page with everything its own page says", async () => {
    await home.projectLink(title).click();
    await expect(sheet.title).toHaveText(title);
    for (const name of projects.saucedemo.sheetParts) await expect(sheet.part(name)).toBeVisible();
    await expect(sheet.root).toContainText(projects.saucedemo.finding);
    await expect(sheet.link("GitHub repository")).toHaveAttribute("href", projects.saucedemo.repo);
  });

  test("a job opens the same way", async () => {
    await home.stopFor("PixaTeq").getByRole("button", { name: /^Read all/ }).click();
    await expect(sheet.title).toHaveText("PixaTeq");
  });

  const ways: Record<string, (page: import("@playwright/test").Page, sheet: DetailSheet) => Promise<unknown>> = {
    Escape: (page) => page.keyboard.press("Escape"),
    "the Close button": (_, open) => open.close.click(),
    "pressing outside": (_, open) => open.pressOutside(),
    "the browser's Back button": (page) => page.goBack(),
  };
  for (const [name, close] of Object.entries(ways)) {
    test(`${name} closes it, at the same place`, async ({ page }) => {
      const link = home.projectLink(title);
      await link.scrollIntoViewIfNeeded();
      await link.click();
      await expect(sheet.root).toBeVisible();
      const before = await page.evaluate(() => window.scrollY);

      await close(page, sheet);

      await expect(sheet.root).toBeHidden();
      await expect(link).toBeFocused();
      await expect(page).toHaveURL(/:\d+\/fly$/);
      expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(2);
    });
  }

  test("after closing, Back leaves the page instead of doing nothing", async ({ page }) => {
    await page.goto("/fly/contact");
    await home.goto();
    await expect(home.root).toHaveAttribute("data-view", "still");
    await home.projectLink(title).click();
    await sheet.close.dblclick();
    await expect(sheet.root).toBeHidden();
    await expect(home.name).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/contact$/);
  });

  test("Forward opens it again", async ({ page }) => {
    await home.projectLink(title).click();
    await expect(sheet.root).toBeVisible();
    await page.goBack();
    await expect(sheet.root).toBeHidden();
    await page.goForward();
    await expect(sheet.title).toHaveText(title);
  });

  test("pressing an empty part of the sheet keeps it open", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await home.projectLink(title).click();
    await expect(sheet.root).toHaveAttribute("data-shown", "");
    await sheet.pressEmptyArea();
    // Closing would go back a step, which takes a moment.
    await page.waitForTimeout(500);
    await expect(sheet.title).toBeVisible();
  });

  test("a drag that starts in the sheet and ends beside it keeps it open", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await home.projectLink(title).click();
    await expect(sheet.root).toHaveAttribute("data-shown", "");
    const box = (await sheet.root.boundingBox())!;
    await page.mouse.move(box.x + box.width - 60, 300);
    await page.mouse.down();
    await page.mouse.move(100, 300, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    await expect(sheet.title).toBeVisible();
  });

  test("going back two pages at once leaves a page that can be used", async ({ page }) => {
    await page.goto("/fly/contact");
    await home.header.homeLink.click();
    await expect(home.root).toHaveAttribute("data-view", "still");
    await home.projectLink(title).click();
    await expect(sheet.root).toBeVisible();
    await page.evaluate(() => window.history.go(-2));
    await expect(page).toHaveURL(/\/contact$/);
    await page.getByLabel("Name").click({ timeout: 5000 });
    await expect(page.getByLabel("Name")).toBeFocused();
    // Next keeps the home page, hidden; its dialog must not stay open there.
    await expect(page.locator("dialog.journey-sheet")).not.toHaveAttribute("open");
  });

  test("a reload keeps the sheet open", async ({ page }) => {
    await home.projectLink(title).click();
    await expect(sheet.root).toBeVisible();
    await page.reload();
    await expect(sheet.title).toHaveText(title);
  });

  test("a reload after the open item was removed shows the page, and others still open", async ({ page }) => {
    await home.projectLink(title).click();
    await expect(sheet.root).toBeVisible();
    // As if the item was unpublished meanwhile: the step in the history points at nothing.
    await page.evaluate(() => {
      const state = { ...window.history.state };
      state.journeySheet = typeof state.journeySheet === "number" ? 1 : "gone";
      window.history.replaceState(state, "");
    });
    await page.reload();
    await expect(home.root).toHaveAttribute("data-view", "still");
    await expect(sheet.root).toBeHidden();
    await expect(home.openingPanel).toHaveCSS("opacity", "1");
    await home.projectLink(title).click();
    await expect(sheet.title).toHaveText(title);
  });

  test("in a new tab, the link opens the project's own page", async ({ page, context }) => {
    const [tab] = await Promise.all([context.waitForEvent("page"), home.projectLink(title).click({ modifiers: ["ControlOrMeta"] })]);
    await expect(tab).toHaveURL(new RegExp(`/projects/${projects.saucedemo.slug}$`));
    await expect(tab.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(sheet.root).toBeHidden();
    expect(page.url()).toMatch(/\/fly$/);
  });
});

test.describe("Without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the link leads to the project's own page", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await expect(home.projectLink(title)).toHaveAttribute("href", `/fly/projects/${projects.saucedemo.slug}`);
  });
});

test.describe("Opening a project in the 3D world", { tag: "@3d" }, () => {
  test.use({ viewport: { width: 1000, height: 640 } });

  test("pressing the 3D object opens it, and closing it brings you back to the same stop", async ({ page }) => {
    test.slow();
    const home = new HomePage(page);
    const sheet = new DetailSheet(page);
    await home.goto("#projects");
    await home.ready();
    const heading = (await home.heading("projects").textContent())!;
    await expect(home.objects).toHaveCount(1, { timeout: 15_000 });

    await home.objects.click();
    await expect(sheet.title).toHaveText(heading);
    await page.keyboard.press("Escape");

    await expect(sheet.root).toBeHidden();
    await expect(home.heading("projects")).toBeInViewport();
    await expect(home.projectLink(heading)).toBeFocused();
  });
});

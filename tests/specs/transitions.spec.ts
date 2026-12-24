import projects from "../data/projects.json";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";
import { ProjectPage } from "../pages/ProjectPage";
import { countViewTransitions } from "../support/view-transitions";

test.describe("Transitions", () => {
  test.beforeEach(async ({ page }) => {
    await new Opening(page).markSeen();
  });

  test("the SauceDemo squares fill in as if the suite runs, and end all filled", async ({ page }) => {
    const project = new ProjectPage(page);
    await project.goto(projects.saucedemo.slug);
    await project.suiteSquares.first().scrollIntoViewIfNeeded();

    await expect(page.locator('[data-testid="suite-square"][data-state="passed"]')).toHaveCount(64, { timeout: 6000 });
    await expect(project.suiteCaption).toBeVisible();
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("the squares are simply all filled", async ({ page }) => {
      await new ProjectPage(page).goto(projects.saucedemo.slug);
      await expect(page.locator('[data-testid="suite-square"][data-state="passed"]')).toHaveCount(64);
    });

    test("the theme switches without a transition", async ({ page, browserName }) => {
      test.skip(browserName !== "chromium", "View Transitions are measured in Chromium");
      const transitions = await countViewTransitions(page);
      const home = new HomePage(page);
      await home.goto();

      await home.header.themeButton.click();

      expect(await home.header.theme()).toBe("dark");
      expect(await transitions()).toBe(0);
    });
  });

  test("the theme spreads from the button using a view transition", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "View Transitions are measured in Chromium");
    const transitions = await countViewTransitions(page);
    const home = new HomePage(page);
    await home.goto();

    await home.header.themeButton.click();

    await expect.poll(() => home.header.theme()).toBe("dark");
    expect(await transitions()).toBeGreaterThan(0);
  });

  test("opening a project animates the move from the list to its page", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "View Transitions are measured in Chromium");
    const transitions = await countViewTransitions(page);
    const home = new HomePage(page);
    await home.goto();

    // As a visitor would: scroll to the project first, which lets Next prefetch its page,
    // so the page renders in the same step as the navigation and the title can morph.
    await home.projectLink(projects.robot.title).scrollIntoViewIfNeeded();
    await page.waitForLoadState("networkidle");
    await home.projectLink(projects.robot.title).click();

    await expect(new ProjectPage(page).title).toHaveText(projects.robot.title);
    expect(await transitions()).toBeGreaterThan(0);
  });
});

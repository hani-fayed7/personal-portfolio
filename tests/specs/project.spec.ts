import projects from "../data/projects.json";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { ProjectPage } from "../pages/ProjectPage";

test.describe("Project pages", () => {
  test("a project opens from the home page", async ({ page }) => {
    const home = new HomePage(page);
    const project = new ProjectPage(page);
    await home.goto();

    await home.projectLink(projects.saucedemo.title).click();

    await expect(page).toHaveURL(new RegExp(`/projects/${projects.saucedemo.slug}$`));
    await expect(project.title).toHaveText(projects.saucedemo.title);
  });

  test("SauceDemo shows the problem, approach, findings and highlights", async ({ page }) => {
    const project = new ProjectPage(page);
    await project.goto(projects.saucedemo.slug);

    for (const name of projects.saucedemo.sections) await expect(project.section(name)).toBeVisible();
    await expect(project.section("What I found")).toContainText(projects.saucedemo.finding);
    await expect(project.link("Code on GitHub")).toHaveAttribute("href", projects.saucedemo.repo);
    await expect(page).toHaveTitle(/SauceDemo Test Automation/);
  });

  test("SauceDemo shows 64 squares, labelled as an illustration", async ({ page }) => {
    const project = new ProjectPage(page);
    await project.goto(projects.saucedemo.slug);

    await expect(project.suiteSquares).toHaveCount(64);
    await expect(project.suiteCaption).toBeVisible();
  });

  test("a section with nothing to say is left out", async ({ page }) => {
    const project = new ProjectPage(page);
    await project.goto(projects.careers.slug);

    for (const name of projects.careers.sections) await expect(project.section(name)).toBeVisible();
    await expect(project.section("What I found")).toHaveCount(0);
    await expect(project.link("Code on GitHub")).toHaveAttribute("href", projects.careers.repo);
  });

  test("the robot page shows both photos with descriptions", async ({ page }) => {
    const project = new ProjectPage(page);
    await project.goto(projects.robot.slug);

    await expect(project.images).toHaveCount(projects.robot.images);
    for (const image of await project.images.all()) {
      await expect(image).toHaveAttribute("alt", /W\.E R\.E\.S\.C\.U\.E robot/);
    }
    await expect(project.section("What I found")).toContainText(projects.robot.finding);
  });

  test("an unknown project shows the not-found page with a way home", async ({ page }) => {
    const response = await page.goto(`/projects/${projects.unknownSlug}`);

    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page doesn't exist");
    await page.getByRole("main").getByRole("link", { name: "Go to the home page" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});

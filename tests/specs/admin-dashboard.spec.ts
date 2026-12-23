import pages from "../data/admin-pages.json";
import { expectHoverFeedback } from "../support/hover";
import { expect, test } from "../fixtures";
import { AdminShell } from "../pages/admin/AdminShell";

test.describe("Dashboard pages without signing in", () => {
  for (const { path } of pages) {
    test(`${path} redirects to the login page`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login$/);
    });
  }

  test("an admin page that doesn't exist also asks to sign in", async ({ page }) => {
    await page.goto("/admin/does-not-exist");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });
});

test.describe("Dashboard navigation", () => {
  test("the menu reaches every dashboard page", async ({ adminPage }) => {
    const shell = new AdminShell(adminPage);
    await adminPage.goto("/admin");

    for (const { nav, path, heading } of pages) {
      await shell.navLink(nav).click();
      await expect(adminPage).toHaveURL(new RegExp(`${path}$`));
      await expect(shell.heading).toHaveText(heading);
    }
  });

  test("the overview shows who is signed in and the latest test run", async ({ adminPage }) => {
    await adminPage.goto("/admin");

    await expect(adminPage.getByText("Signed in as info@hanifayed.me")).toBeVisible();
    await expect(adminPage.getByRole("main")).toContainText("No test runs yet.");
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 360, height: 740 } });

    test("no dashboard page scrolls sideways", async ({ adminPage }) => {
      for (const { path } of pages) {
        await adminPage.goto(path);
        const overflow = await adminPage.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, path).toBeLessThanOrEqual(0);
      }
    });
  });
});

test.describe("Dashboard buttons", () => {
  test("every kind of button responds to hover", async ({ adminPage }) => {
    await adminPage.goto("/admin/files");
    for (const name of ["Upload CV", "Remove CV", "Upload image"]) {
      await expectHoverFeedback(adminPage.getByRole("button", { name, exact: true }));
    }
    await adminPage.goto("/admin/projects");
    await expectHoverFeedback(adminPage.getByRole("link", { name: "Add a project" }));
    await expectHoverFeedback(adminPage.getByRole("main").getByRole("link", { name: "SauceDemo Test Automation" }));
  });
});

test.describe("Skills in the dashboard", () => {
  test("are grouped the same way as on the site", async ({ adminPage }) => {
    await adminPage.goto("/admin/skills");
    const main = adminPage.getByRole("main");

    for (const [group, skill] of [
      ["Programming languages", "Python"],
      ["Tools", "Playwright"],
      ["Ways of testing", "API testing"],
    ]) {
      const section = main.getByRole("region", { name: group });
      await expect(section.getByRole("heading", { level: 2 })).toHaveText(new RegExp(`^${group} \\(\\d+\\)$`));
      await expect(section.getByRole("link", { name: skill, exact: true })).toBeVisible();
    }
    await expect(main.getByRole("region", { name: "Tools" }).getByRole("link", { name: "Python", exact: true })).toHaveCount(0);
  });
});

test.describe("Dashboard theme", () => {
  test("the dashboard has the theme button too, and shares the choice with the site", async ({ adminPage }) => {
    await adminPage.goto("/admin");
    const themeButton = adminPage.getByRole("button", { name: /Switch to (dark|light) theme/ });

    await expect(themeButton).toHaveAccessibleName("Switch to dark theme");
    await themeButton.click();
    await expect(adminPage.locator("html")).toHaveAttribute("data-theme", "dark");

    await adminPage.goto("/");
    await expect(adminPage.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});

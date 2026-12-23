import pages from "../data/admin-pages.json";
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

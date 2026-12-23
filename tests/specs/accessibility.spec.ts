import AxeBuilder from "@axe-core/playwright";
import projects from "../data/projects.json";
import { expect, test } from "../fixtures";

const publicPages = [
  { name: "home page", path: "/" },
  { name: "contact page", path: "/contact" },
  { name: "SauceDemo project", path: `/projects/${projects.saucedemo.slug}` },
  { name: "Careers Portal project", path: `/projects/${projects.careers.slug}` },
  { name: "robot project", path: `/projects/${projects.robot.slug}` },
  { name: "not-found page", path: `/projects/${projects.unknownSlug}` },
];

const adminPages = [
  { name: "admin login", path: "/admin/login" },
  { name: "forgot password", path: "/admin/forgot-password" },
];

const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe("Accessibility (WCAG 2.2 A and AA)", () => {
  for (const theme of ["light", "dark"] as const) {
    for (const { name, path } of publicPages) {
      test(`the ${name} has no detectable violations in the ${theme} theme`, async ({ page }) => {
        await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

        const results = await new AxeBuilder({ page }).withTags(tags).analyze();

        expect(results.violations).toEqual([]);
      });
    }
  }

  for (const { name, path } of adminPages) {
    test(`the ${name} has no detectable violations`, async ({ page }) => {
      await page.goto(path);

      const results = await new AxeBuilder({ page }).withTags(tags).analyze();

      expect(results.violations).toEqual([]);
    });
  }

  test("the contact form's error messages have no detectable violations", async ({ page }) => {
    await page.goto("/contact");
    await page.getByRole("button", { name: "Send message" }).click();

    const results = await new AxeBuilder({ page }).withTags(tags).analyze();

    expect(results.violations).toEqual([]);
  });
});

test.describe("Dashboard accessibility (WCAG 2.2 A and AA)", () => {
  const dashboardPages = [
    "/admin",
    "/admin/site",
    "/admin/projects",
    "/admin/skills/new",
    "/admin/files",
    "/admin/messages",
    "/admin/test-runs",
  ];

  for (const path of dashboardPages) {
    test(`${path} has no detectable violations`, async ({ adminPage }) => {
      await adminPage.goto(path);
      await expect(adminPage.getByRole("heading", { level: 1 })).toBeVisible();

      const results = await new AxeBuilder({ page: adminPage }).withTags(tags).analyze();

      expect(results.violations).toEqual([]);
    });
  }
});

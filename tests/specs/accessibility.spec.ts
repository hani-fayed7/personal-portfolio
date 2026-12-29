import AxeBuilder from "@axe-core/playwright";
import projects from "../data/projects.json";
import { expect, test } from "../fixtures";

const publicPages = [
  { name: "home page", path: "/" },
  { name: "previous home page", path: "/fly" },
  { name: "contact page", path: "/fly/contact" },
  { name: "SauceDemo project", path: `/fly/projects/${projects.saucedemo.slug}` },
  { name: "Careers Portal project", path: `/fly/projects/${projects.careers.slug}` },
  { name: "robot project", path: `/fly/projects/${projects.robot.slug}` },
  { name: "not-found page", path: `/fly/projects/${projects.unknownSlug}` },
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
    await page.goto("/fly/contact");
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

test.describe("Delete confirmation", () => {
  test("the open dialog is readable, including the Yes, delete button", async ({ adminPage }) => {
    await adminPage.goto("/admin/projects");
    await adminPage.getByRole("main").getByRole("link", { name: "SauceDemo Test Automation" }).click();
    await adminPage.getByRole("button", { name: "Delete", exact: true }).click();
    const dialog = adminPage.getByRole("dialog");
    const confirm = dialog.getByRole("button", { name: "Yes, delete" });
    await expect(confirm).toBeVisible();
    // The label must stand out from the button before any hover (it once rendered red on red).
    const [text, fill] = await confirm.evaluate((element) => [getComputedStyle(element).color, getComputedStyle(element).backgroundColor]);
    expect(text).not.toBe(fill);

    const results = await new AxeBuilder({ page: adminPage }).include("dialog").withTags(tags).analyze();

    expect(results.violations).toEqual([]);
    await dialog.getByRole("button", { name: "Cancel" }).click();
  });
});

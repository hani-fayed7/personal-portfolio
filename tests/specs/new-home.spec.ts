import site from "../data/site.json";
import { expect, test } from "../fixtures";

// The new design's home page is only a starting point for now: the published content.
test.describe("New home page", () => {
  test("shows the published content, with the parts the dashboard's previews go to", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: site.name })).toBeVisible();
    for (const id of ["about", "experience", "skills", "projects"]) await expect(page.locator(`section#${id}`)).toBeVisible();
    for (const company of site.companies) await expect(page.locator("section#experience")).toContainText(company);
    for (const project of site.projects) await expect(page.locator("section#projects").getByRole("link", { name: project.title })).toBeVisible();
  });

  test("leads to the previous design", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "See the previous design" }).click();
    await expect(page).toHaveURL(/\/fly$/);
    await expect(page.locator(".journey")).toBeVisible();
  });

  for (const path of ["/contact", `/projects/${site.projects[0].slug}`]) {
    test(`${path} opens the previous design's page for now`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page).toHaveURL(new RegExp(`/fly${path}$`));
    });
  }
});

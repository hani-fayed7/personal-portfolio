import projects from "../data/projects.json";
import { expect, test } from "../fixtures";

const pages = [
  { path: "/", title: "Hani Fayed | QA Engineer in Beirut" },
  { path: "/contact", title: "Contact | Hani Fayed" },
  { path: `/projects/${projects.saucedemo.slug}`, title: `${projects.saucedemo.title} | Hani Fayed` },
  { path: `/projects/${projects.careers.slug}`, title: `${projects.careers.title} | Hani Fayed` },
  { path: `/projects/${projects.robot.slug}`, title: `${projects.robot.title} | Hani Fayed` },
];

test.describe("Search engines and link previews", () => {
  test("every public page has its own title and description", async ({ page }) => {
    const descriptions = new Set<string>();
    for (const { path, title } of pages) {
      await page.goto(path);
      await expect(page).toHaveTitle(title);
      const description = await page.locator('meta[name="description"]').getAttribute("content");
      expect(description, `${path} has a description`).toBeTruthy();
      descriptions.add(description!);
    }
    expect(descriptions.size).toBe(pages.length);
  });

  test("the sitemap lists the public pages", async ({ request, baseURL }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();

    for (const { path } of pages) {
      expect(sitemap).toContain(`<loc>${new URL(path, baseURL).href.replace(/\/$/, "")}`);
    }
    expect(sitemap).not.toContain("/admin");
  });

  test("robots.txt keeps the dashboard out of search engines", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();

    expect(robots).toContain("Disallow: /admin");
    expect(robots).toMatch(/Sitemap: .*\/sitemap\.xml/);
  });
});

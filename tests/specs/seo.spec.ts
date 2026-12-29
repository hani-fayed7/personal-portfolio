import projects from "../data/projects.json";
import { expect, test } from "../fixtures";

const pages = [
  { path: "/", title: "Hani Fayed | QA Engineer" },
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

  test("every public page has a link preview image that loads", async ({ page, request }) => {
    const images = new Set<string>();
    for (const { path } of pages) {
      await page.goto(path);
      const image = await page.locator('meta[property="og:image"]').getAttribute("content");
      expect(image, `${path} has a preview image`).toBeTruthy();
      expect(await page.locator('meta[property="og:image:alt"]').getAttribute("content"), `${path} describes its image`).toBeTruthy();
      expect(await page.locator('meta[name="twitter:card"]').getAttribute("content")).toBe("summary_large_image");
      const url = new URL(image!);
      const response = await request.get(url.pathname + url.search);
      expect(response.status(), `${path} image loads`).toBe(200);
      expect(response.headers()["content-type"]).toBe("image/png");
      const png = await response.body();
      // A PNG's width and height are stored at bytes 16 to 23.
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], `${path} image size`).toEqual([1200, 630]);
      images.add(url.pathname);
    }
    // Each project has its own picture; the new home page and the previous design each have one.
    expect(images.size).toBe(2 + 3);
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

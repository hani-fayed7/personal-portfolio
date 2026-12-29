import { cvContent } from "@/db/seed/cv-content";
import site from "../data/site.json";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";

const count = 1 + 1 + site.companies.length + 2 + site.projects.length + 1;

async function expectStillPage(home: HomePage) {
  await expect(home.root).toHaveAttribute("data-view", "still", { timeout: 15_000 });
  await expect(home.scene).toHaveCount(0);
  await expect(home.stops).toHaveCount(count);
  await expect(home.name).toBeVisible();
  // Every stop but the opening has its picture, and each one loads.
  for (const stop of (await home.stops.all()).slice(1)) {
    await stop.scrollIntoViewIfNeeded();
    const picture = stop.locator("[data-still] img:visible");
    await expect(picture).toHaveCount(1);
    await expect.poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  }
}

test.describe("The still version of the journey", () => {
  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("shows every stop with a picture, and nothing moves", async ({ page }) => {
      const home = new HomePage(page);
      await home.goto();
      await expectStillPage(home);
      await expect(home.bug).toHaveCount(0);
    });

    test("the portrait has the description from the dashboard", async ({ page }) => {
      const home = new HomePage(page);
      await home.goto();
      await expect(home.root).toHaveAttribute("data-view", "still");
      await expect(home.section("about").getByRole("img")).toHaveAccessibleName(cvContent.site.portraitAlt);
    });

    test("does not download the 3D code", async ({ page }) => {
      const scripts: Promise<string>[] = [];
      page.on("response", (response) => response.request().resourceType() === "script" && scripts.push(response.text().catch(() => "")));
      const home = new HomePage(page);
      await home.goto();
      await expect(home.root).toHaveAttribute("data-view", "still");
      await page.waitForLoadState("networkidle");
      expect((await Promise.all(scripts)).filter((text) => text.includes("WebGLRenderer")).length).toBe(0);
    });

    for (const id of ["skills", "projects"]) {
      test(`a link such as /#${id} opens at that stop`, async ({ page }) => {
        const home = new HomePage(page);
        await home.goto(`#${id}`);
        await expect(home.root).toHaveAttribute("data-view", "still");
        await expect(home.heading(id)).toBeInViewport();
      });
    }

    test("the menu goes to its stop at once, with the keyboard's focus", async ({ page }) => {
      const home = new HomePage(page);
      await home.goto();
      await expect(home.root).toHaveAttribute("data-view", "still");
      await home.header.navLink("Projects").click();
      await expect(home.heading("projects")).toBeInViewport();
      await expect(home.heading("projects")).toBeFocused();
      await expect(page).toHaveURL(/\/fly#projects$/);
    });
  });

  test("a browser without 3D gets the same page", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type.startsWith("webgl")) return null;
        return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
      } as typeof original;
    });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const home = new HomePage(page);
    await home.goto();
    await expectStillPage(home);
    expect(errors).toEqual([]);
  });
});

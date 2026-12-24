import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";
import { PageBugHunt } from "../pages/PageBugHunt";

const scene = '[data-blueprint-scene] canvas';
const still = "[data-blueprint-still]";

test.describe("3D blueprint hero", () => {
  test.beforeEach(async ({ page }) => {
    await new Opening(page).markSeen();
  });

  test.describe("on a wide screen with a mouse", () => {
    test.use({ viewport: { width: 1440, height: 900 } });

    test("the 3D window loads, hidden from screen readers, with three bugs to catch", async ({ page }) => {
      const webgl = await page.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl2")));
      test.skip(!webgl, "This browser has no WebGL here (Firefox on the CI machine)");
      const hunt = new PageBugHunt(page);
      await new HomePage(page).goto();

      await expect(page.locator(scene)).toHaveCount(1, { timeout: 8000 });
      await expect(page.locator("[data-blueprint-scene]")).toHaveAttribute("aria-hidden", "true");
      await expect(page.locator(still)).toBeHidden();
      await expect(hunt.counter).toHaveText("0 of 43 bugs found");

      // The scene publishes where its uncaught bugs are on screen (for automated checks).
      const host = page.locator("[data-blueprint-scene]");
      await expect.poll(async () => JSON.parse((await host.getAttribute("data-bug-screen")) ?? "[]").length).toBe(3);
      const box = (await host.boundingBox())!;
      const [bug] = JSON.parse((await host.getAttribute("data-bug-screen"))!) as { x: number; y: number }[];
      await page.mouse.click(box.x + bug.x, box.y + bug.y);

      await expect(hunt.counter).toHaveText("1 of 43 bugs found");
      await expect.poll(async () => JSON.parse((await host.getAttribute("data-bug-screen")) ?? "[]").length).toBe(2);
    });
  });

  test.describe("in a browser without WebGL", () => {
    test.use({ viewport: { width: 1440, height: 900 } });

    test("the page still works and the 3D window is simply left out", async ({ page }) => {
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
          if (type.startsWith("webgl") || type === "experimental-webgl") return null;
          return (original as (...args: unknown[]) => RenderingContext | null).call(this, type, ...rest);
        } as typeof original;
      });
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const home = new HomePage(page);
      await home.goto();
      await page.waitForTimeout(2500);

      await expect(home.sectionHeading("projects")).toHaveText("Projects");
      await expect(page.locator(scene)).toHaveCount(0);
      await expect(new PageBugHunt(page).counter).toHaveText("0 of 40 bugs found");
      expect(errors).toEqual([]);
    });
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("shows a still line drawing instead of the 3D scene", async ({ page, browserName }) => {
      test.skip(browserName === "firefox", "Firefox has no mobile emulation");
      await new HomePage(page).goto();
      await page.waitForTimeout(1500);

      await expect(page.locator(scene)).toHaveCount(0);
      await expect(page.locator(still)).toBeVisible();
      await expect(page.locator(still)).toHaveAttribute("aria-hidden", "true");
    });
  });
});

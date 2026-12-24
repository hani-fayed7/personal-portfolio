import { expect, test } from "../fixtures";
import { BugGame } from "../pages/BugGame";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";

test.describe("Bug game in the home opening", () => {
  test.beforeEach(async ({ page }) => {
    await new Opening(page).markSeen(); // skip the check sequence: the game starts at once
  });

  test.describe("with reduced motion (still bugs)", () => {
    // Tall enough to show the whole opening, so every bug can be clicked.
    test.use({ reducedMotion: "reduce", viewport: { width: 1280, height: 1100 } });

    test("the counter shows every bug on the page, and finding them all ends with a message", async ({ page }) => {
      const game = new BugGame(page);
      await new HomePage(page).goto();
      await expect(game.counter).toHaveText("0 of 25 bugs found");
      await expect(game.canvas).toHaveAttribute("aria-hidden", "true");
      await expect(game.counter).toHaveAttribute("aria-hidden", "true");

      const bugs = await game.bugPositions();
      expect(bugs).toHaveLength(25);
      await page.mouse.click(bugs[0].x, bugs[0].y);
      await expect(game.counter).toHaveText("1 of 25 bugs found");
      for (const bug of bugs.slice(1)) await page.mouse.click(bug.x, bug.y);

      await expect(game.counter).toHaveText("All 25 bugs found. Nice catch.");
    });

    test("bugs stay still and the cursor stays normal", async ({ page }) => {
      const game = new BugGame(page);
      await new HomePage(page).goto();
      await expect(game.counter).toBeVisible();
      const before = await game.snapshot();
      await page.waitForTimeout(700);

      expect(await game.snapshot()).toBe(before);
      expect(await game.section.evaluate((element) => getComputedStyle(element).cursor)).not.toBe("none");
    });

    test("there are about 25 bugs on a desktop", async ({ page }) => {
      const game = new BugGame(page);
      await new HomePage(page).goto();
      await expect(game.counter).toBeVisible();

      expect(await game.bugPositions()).toHaveLength(25);
    });
  });

  test("bugs drift, and pause while the opening is off screen", async ({ page }) => {
    const game = new BugGame(page);
    await new HomePage(page).goto();
    await expect(game.counter).toBeVisible();

    const first = await game.snapshot();
    await page.waitForTimeout(600);
    expect(await game.snapshot()).not.toBe(first);

    await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const hidden = await game.snapshot();
    await page.waitForTimeout(600);
    expect(await game.snapshot()).toBe(hidden);
  });

  test("the magnifier is small, about 80 px across", async ({ page }) => {
    const game = new BugGame(page);
    await new HomePage(page).goto();
    await expect(game.counter).toBeVisible();
    const box = (await game.section.boundingBox())!;
    // Empty space on the right of the opening, well inside the window.
    const point = { x: box.x + box.width - 90, y: box.y + 320 };
    const before = await game.snapshot();
    await page.mouse.move(point.x, point.y);

    // The lens ring is drawn on the canvas on the next frame: measure how far its dark pixels reach.
    const measure = () => game.canvas.evaluate((canvas: HTMLCanvasElement, at) => {
      const context = canvas.getContext("2d")!;
      const scale = canvas.width / canvas.clientWidth;
      const rect = canvas.getBoundingClientRect();
      const y = Math.round((at.y - rect.top) * scale);
      const row = context.getImageData(0, y, canvas.width, 1).data;
      const opaque: number[] = [];
      for (let x = 0; x < canvas.width; x += 1) if (row[x * 4 + 3] > 200) opaque.push(x);
      return opaque.length ? (Math.max(...opaque) - Math.min(...opaque)) / scale : 0;
    }, point);
    expect(before).not.toBe("");
    await expect.poll(measure).toBeGreaterThan(60);
    expect(await measure()).toBeLessThan(100);
  });

  test("with a mouse the cursor is a magnifier over empty space, but normal over buttons", async ({ page }) => {
    const game = new BugGame(page);
    const home = new HomePage(page);
    await home.goto();
    await expect(game.counter).toBeVisible();

    expect(await game.section.evaluate((element) => getComputedStyle(element).cursor)).toBe("none");
    expect(await home.viewProjects.evaluate((element) => getComputedStyle(element).cursor)).not.toBe("none");
    expect(await home.name.evaluate((element) => getComputedStyle(element).cursor)).not.toBe("none");
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });

    test("there are about 10 bugs, no magnifier, and they can be tapped", async ({ page, browserName }) => {
      test.skip(browserName === "firefox", "Firefox has no mobile emulation");
      const game = new BugGame(page);
      await new HomePage(page).goto();
      await expect(game.counter).toBeVisible();

      await expect(game.counter).toHaveText("0 of 10 bugs found");
      const bugs = await game.bugPositions();
      expect(bugs).toHaveLength(10);
      expect(await game.section.evaluate((element) => getComputedStyle(element).cursor)).not.toBe("none");

      await page.touchscreen.tap(bugs[0].x, bugs[0].y);
      await expect(game.counter).toHaveText("1 of 10 bugs found");
    });
  });
});

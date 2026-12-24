import { expect, test } from "../fixtures";
import { BugGame } from "../pages/BugGame";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";

test.describe("Bug game in the home opening", () => {
  test.beforeEach(async ({ page }) => {
    await new Opening(page).markSeen(); // skip the check sequence: the game starts at once
  });

  test.describe("with reduced motion (still bugs)", () => {
    test.use({ reducedMotion: "reduce" });

    test("finding five bugs counts up and ends with a message", async ({ page }) => {
      const game = new BugGame(page);
      await new HomePage(page).goto();
      await expect(game.counter).toHaveText("0 of 5 bugs found");
      await expect(game.canvas).toHaveAttribute("aria-hidden", "true");
      await expect(game.counter).toHaveAttribute("aria-hidden", "true");

      const bugs = await game.bugPositions();
      expect(bugs.length).toBeGreaterThanOrEqual(5);
      for (const [index, bug] of bugs.slice(0, 4).entries()) {
        await page.mouse.click(bug.x, bug.y);
        await expect(game.counter).toHaveText(`${index + 1} of 5 bugs found`);
      }
      await page.mouse.click(bugs[4].x, bugs[4].y);
      await expect(game.counter).toHaveText("All 5 bugs found. Nice catch.");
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

      const count = (await game.bugPositions()).length;
      expect(count).toBeGreaterThanOrEqual(18);
      expect(count).toBeLessThanOrEqual(25);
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

      const bugs = await game.bugPositions();
      expect(bugs.length).toBeGreaterThanOrEqual(6);
      expect(bugs.length).toBeLessThanOrEqual(10);
      expect(await game.section.evaluate((element) => getComputedStyle(element).cursor)).not.toBe("none");

      await page.touchscreen.tap(bugs[0].x, bugs[0].y);
      await expect(game.counter).toHaveText("1 of 5 bugs found");
    });
  });
});

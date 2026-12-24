import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";
import { PageBugHunt } from "../pages/PageBugHunt";

const TEXT_AND_CONTROLS = "h1, h2, h3, p, li, a, button, img, figure, input, textarea, label";

// Below 1024 px the 3D hero (with its own three bugs) does not load, so the page has exactly 40.
test.describe("Bug hunt across the whole page", () => {
  test.use({ viewport: { width: 1000, height: 800 } });
  test.beforeEach(async ({ page }) => {
    await new Opening(page).markSeen();
  });

  test.describe("with reduced motion (still bugs)", () => {
    test.use({ reducedMotion: "reduce", viewport: { width: 1000, height: 800 } });

    test("bugs live in every section, never on text or controls, behind a fixed counter", async ({ page }) => {
      const hunt = new PageBugHunt(page);
      const home = new HomePage(page);
      await home.goto();
      await expect(hunt.counter).toHaveText("0 of 40 bugs found");
      await expect(hunt.canvas).toHaveAttribute("aria-hidden", "true");
      await expect(hunt.counter).toHaveAttribute("aria-hidden", "true");
      expect(await hunt.counter.evaluate((element) => getComputedStyle(element).position)).toBe("fixed");

      let sectionsWithBugs = 0;
      for (const id of ["about", "experience", "skills", "projects", "tests"]) {
        await home.section(id).evaluate((element) => element.scrollIntoView());
        await page.waitForTimeout(150);
        const bugs = await hunt.visibleBugs();
        if (bugs.length) sectionsWithBugs += 1;
        const onSomething = await page.evaluate(
          ({ points, selector }) =>
            points.filter((point) => document.elementFromPoint(point.x, point.y)?.closest(selector)).length,
          { points: bugs, selector: TEXT_AND_CONTROLS },
        );
        expect(onSomething, `bugs drawn on text or controls in #${id}`).toBe(0);
      }
      expect(sectionsWithBugs).toBeGreaterThanOrEqual(4);
    });

    test("a caught bug counts, and stays caught after a reload", async ({ page }) => {
      const hunt = new PageBugHunt(page);
      await new HomePage(page).goto();
      await expect(hunt.counter).toHaveText("0 of 40 bugs found");
      await page.mouse.wheel(0, 900);
      await page.waitForTimeout(200);

      const [bug] = await hunt.visibleBugs();
      await page.mouse.click(bug.x, bug.y);
      await expect(hunt.counter).toHaveText("1 of 40 bugs found");

      await page.reload();
      await expect(hunt.counter).toHaveText("1 of 40 bugs found");
    });

    test("finding every bug on the page ends with a message", async ({ page }) => {
      test.slow();
      const hunt = new PageBugHunt(page);
      await new HomePage(page).goto();
      await expect(hunt.counter).toHaveText("0 of 40 bugs found");

      // Sweep down the page clicking every bug in view, as a visitor would; go round
      // again (at most three times) if one was missed.
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let sweep = 0; sweep < 3 && !(await hunt.counter.innerText()).startsWith("All"); sweep += 1) {
        for (let top = 0; top < height; top += 450) {
          await page.evaluate((y) => window.scrollTo(0, y), top);
          await page.waitForTimeout(120);
          for (const bug of await hunt.visibleBugs()) await page.mouse.click(bug.x, bug.y);
        }
      }

      await expect(hunt.counter).toHaveText("All 40 bugs found. Nice catch.");
    });

    test("bugs stay still", async ({ page }) => {
      const hunt = new PageBugHunt(page);
      await new HomePage(page).goto();
      await expect(hunt.counter).toHaveText(/of 40/);
      const before = await hunt.snapshot();
      await page.waitForTimeout(700);
      expect(await hunt.snapshot()).toBe(before);
    });
  });

  test("with a mouse, a small magnifier appears over empty space but not over text", async ({ page }) => {
    const hunt = new PageBugHunt(page);
    const home = new HomePage(page);
    await home.goto();
    await expect(hunt.counter).toHaveText(/of 40/);

    const empty = { x: 970, y: 300 }; // the empty right side of the opening
    await page.mouse.move(empty.x, empty.y);
    await expect.poll(() => hunt.lensWidthAt(empty)).toBeGreaterThan(40);
    expect(await hunt.lensWidthAt(empty)).toBeLessThan(70);
    expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).toBe("none");

    const name = (await home.name.boundingBox())!;
    const onText = { x: name.x + name.width / 2, y: name.y + name.height / 2 };
    await page.mouse.move(onText.x, onText.y);
    await expect.poll(() => hunt.lensWidthAt(onText)).toBe(0);
    expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).not.toBe("none");
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });

    test("there are 15 bugs, no magnifier, and they can be tapped", async ({ page, browserName }) => {
      test.skip(browserName === "firefox", "Firefox has no mobile emulation");
      const hunt = new PageBugHunt(page);
      await new HomePage(page).goto();
      await expect(hunt.counter).toHaveText("0 of 15 bugs found");

      for (let top = 0; top < 6000; top += 600) {
        await page.evaluate((y) => window.scrollTo(0, y), top);
        await page.waitForTimeout(120);
        const [bug] = await hunt.visibleBugs();
        if (bug) {
          await page.touchscreen.tap(bug.x, bug.y);
          break;
        }
      }
      await expect(hunt.counter).toHaveText("1 of 15 bugs found");
    });
  });
});

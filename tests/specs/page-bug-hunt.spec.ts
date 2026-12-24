import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";
import { PageBugHunt } from "../pages/PageBugHunt";

const TEXT_AND_CONTROLS = "h1, h2, h3, p, li, a, button, img, figure, input, textarea, label";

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

      if (!(await hunt.counter.innerText()).startsWith("All")) {
        // Explain which bug was missed, so an occasional failure can be traced.
        expect(await hunt.counter.innerText(), await hunt.describeUnfound()).toBe("All 40 bugs found. Nice catch.");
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

  test("with a mouse, the cursor is always a small magnifier, over empty space and over text", async ({ page }) => {
    const hunt = new PageBugHunt(page);
    const home = new HomePage(page);
    await home.goto();
    await expect(hunt.counter).toHaveText(/of 40/);

    const empty = { x: 970, y: 300 }; // the empty right side of the opening
    await page.mouse.move(empty.x, empty.y);
    await expect.poll(() => hunt.lensWidthAt(empty)).toBeGreaterThan(20);
    expect(await hunt.lensWidthAt(empty)).toBeLessThan(36);
    expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).toBe("none");

    const name = (await home.name.boundingBox())!;
    const onText = { x: name.x + name.width / 2, y: name.y + name.height / 2 };
    await page.mouse.move(onText.x, onText.y);
    await expect.poll(() => hunt.lensWidthAt(onText)).toBeGreaterThan(20);
    expect(await hunt.lensWidthAt(onText)).toBeLessThan(36);
    expect(await home.name.evaluate((element) => getComputedStyle(element).cursor)).toBe("none");
  });

  test("the magnifier enlarges the page itself, lined up with what is under the mouse", async ({ page }) => {
    // Test only: open the lens's private layer so the test can see what it shows.
    await page.addInitScript(() => {
      const attach = Element.prototype.attachShadow;
      Element.prototype.attachShadow = function (this: Element) {
        const root = attach.call(this, { mode: "open" });
        (window as unknown as { lensRoot: ShadowRoot }).lensRoot = root;
        return root;
      };
    });
    const hunt = new PageBugHunt(page);
    const home = new HomePage(page);
    await home.goto();
    await expect(hunt.counter).toHaveText(/of 40/);
    const lens = page.locator("[data-magnifier-lens]");

    /** The text of what the lens shows at its centre, and of what is really under the mouse. */
    const shownAndReal = (point: { x: number; y: number }) =>
      page.evaluate(({ x, y }) => {
        const root = (window as unknown as { lensRoot: ShadowRoot }).lensRoot;
        const real = document.elementFromPoint(x, y);
        // The lens takes no clicks (inert, no pointer events), so hit-testing would look
        // straight through it: allow it for this one look.
        const host = root.host as HTMLElement;
        host.inert = false;
        host.style.pointerEvents = "auto";
        const shown = root.elementFromPoint(x, y);
        host.style.pointerEvents = "none";
        host.inert = true;
        return [shown?.textContent?.trim().slice(0, 40), real?.textContent?.trim().slice(0, 40)];
      }, point);

    // Show the lens at the top first, so its copy of the page is made before scrolling.
    await page.mouse.move(970, 300, { steps: 3 });
    await expect(lens).toBeVisible();
    await expect(lens).toHaveAttribute("aria-hidden", "true");

    // Then words further down the page, below the sticky header.
    for (const text of ["Education", "Languages", "Featured project"]) {
      const target = page.getByText(text, { exact: true }).first();
      await target.scrollIntoViewIfNeeded();
      await page.mouse.wheel(0, -120);
      await page.waitForTimeout(300);
      const box = (await target.boundingBox())!;
      const point = { x: Math.round(box.x + 10), y: Math.round(box.y + box.height / 2) };
      await page.mouse.move(point.x, point.y, { steps: 3 });
      await page.waitForTimeout(200);
      const [shown, real] = await shownAndReal(point);
      expect(shown, `the lens over "${text}"`).toBe(real);
    }

    // The enlarged copy is invisible to assistive technology and to the page's own lookups.
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });

  test("over a link or button, the magnifier wraps around its border", async ({ page }) => {
    const hunt = new PageBugHunt(page);
    const home = new HomePage(page);
    await home.goto();
    await expect(hunt.counter).toHaveText(/of 40/);

    const box = (await home.viewProjects.boundingBox())!;
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await page.mouse.move(middle.x, middle.y, { steps: 3 });
    // The ring grows to the button's width (plus a few pixels of breathing room).
    await expect.poll(() => hunt.lensWidthAt(middle)).toBeGreaterThan(box.width);
    expect(await hunt.lensWidthAt(middle)).toBeLessThan(box.width + 20);
    expect(await home.viewProjects.evaluate((element) => getComputedStyle(element).cursor)).toBe("none");

    // Back on empty space it is a small magnifier again.
    const empty = { x: 970, y: 300 };
    await page.mouse.move(empty.x, empty.y, { steps: 3 });
    await expect.poll(() => hunt.lensWidthAt(empty)).toBeLessThan(36);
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

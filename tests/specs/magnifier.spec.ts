import { expect, test } from "../fixtures";
import { ContactPage } from "../pages/ContactPage";
import { MagnifierPointer } from "../pages/MagnifierPointer";
import { ProjectPage } from "../pages/ProjectPage";
import projects from "../data/projects.json";

test.describe("Magnifier pointer", () => {
  test.use({ viewport: { width: 1000, height: 800 } });

  test("with a mouse, the pointer is always a small magnifier, over empty space and over text", async ({ page }) => {
    const pointer = new MagnifierPointer(page);
    const contact = new ContactPage(page);
    await contact.goto();
    await pointer.ready();
    await expect(pointer.ring).toHaveAttribute("aria-hidden", "true");

    const empty = { x: 12, y: 400 }; // the empty left margin
    await page.mouse.move(empty.x + 20, empty.y);
    const beside = { x: empty.x + 20, y: empty.y };
    await expect.poll(() => pointer.widthAt(beside)).toBeGreaterThan(20);
    expect(await pointer.widthAt(beside)).toBeLessThan(36);
    expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).toBe("none");

    const heading = (await contact.heading.boundingBox())!;
    const onText = { x: heading.x + 60, y: heading.y + heading.height / 2 };
    await page.mouse.move(onText.x, onText.y);
    await expect.poll(() => pointer.widthAt(onText)).toBeGreaterThan(20);
    expect(await pointer.widthAt(onText)).toBeLessThan(36);
    expect(await contact.heading.evaluate((element) => getComputedStyle(element).cursor)).toBe("none");
  });

  test("it enlarges the page itself, lined up with what is under the mouse", async ({ page }) => {
    const pointer = new MagnifierPointer(page);
    await pointer.openLens();
    await new ProjectPage(page).goto(projects.saucedemo.slug);
    await pointer.ready();

    // Show the lens at the top first, so its copy of the page is made before scrolling.
    await page.mouse.move(12, 400, { steps: 3 });
    await expect(pointer.lens).toBeVisible();
    await expect(pointer.lens).toHaveAttribute("aria-hidden", "true");

    const headings = page.getByRole("main").getByRole("heading", { level: 2 });
    expect(await headings.count()).toBeGreaterThan(1);
    for (const heading of await headings.all()) {
      await pointer.centre(heading);
      const box = (await heading.boundingBox())!;
      const point = { x: Math.round(box.x + 10), y: Math.round(box.y + box.height / 2) };
      await page.mouse.move(point.x, point.y, { steps: 3 });
      await page.waitForTimeout(200);
      const [shown, real] = await pointer.shownAndReal(point);
      expect(real).toBe((await heading.innerText()).slice(0, 40));
      expect(shown).toBe(real);
    }

    // The enlarged copy is invisible to assistive technology and to the page's own lookups.
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });

  test("over a button, it turns into the button's border", async ({ page }) => {
    const pointer = new MagnifierPointer(page);
    const contact = new ContactPage(page);
    await contact.goto();
    await pointer.ready();

    await pointer.centre(contact.send);
    const box = (await contact.send.boundingBox())!;
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await page.mouse.move(middle.x, middle.y, { steps: 3 });
    // The ring grows to the button's width (plus a few pixels of breathing room).
    await expect.poll(() => pointer.widthAt(middle)).toBeGreaterThan(box.width);
    expect(await pointer.widthAt(middle)).toBeLessThan(box.width + 20);
    expect(await contact.send.evaluate((element) => getComputedStyle(element).cursor)).toBe("none");

    // Back on empty space it is a small magnifier again.
    const empty = { x: 30, y: middle.y };
    await page.mouse.move(empty.x, empty.y, { steps: 3 });
    await expect.poll(() => pointer.widthAt(empty)).toBeLessThan(36);
  });

  test("text fields keep the normal text cursor", async ({ page }) => {
    const pointer = new MagnifierPointer(page);
    const contact = new ContactPage(page);
    await contact.goto();
    await pointer.ready();
    await page.mouse.move(30, 400, { steps: 3 });
    await expect(pointer.lens).toBeVisible();

    await contact.name.hover();
    await expect(pointer.lens).toBeHidden();
    expect(await contact.name.evaluate((element) => getComputedStyle(element).cursor)).not.toBe("none");
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("the normal pointer stays", async ({ page }) => {
      const pointer = new MagnifierPointer(page);
      await new ContactPage(page).goto();
      await page.waitForLoadState("networkidle");
      await page.mouse.move(30, 400, { steps: 3 });
      await expect(pointer.ring).toHaveCount(0);
      expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).not.toBe("none");
    });
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("there is no magnifier", async ({ page, browserName }) => {
      test.skip(browserName === "firefox", "Firefox has no mobile emulation");
      const pointer = new MagnifierPointer(page);
      const contact = new ContactPage(page);
      await contact.goto();
      await page.waitForLoadState("networkidle");
      await contact.heading.tap();
      await expect(pointer.ring).toHaveCount(0);
      await expect(pointer.lens).toHaveCount(0);
    });
  });
});

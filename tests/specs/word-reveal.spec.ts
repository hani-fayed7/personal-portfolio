import { expect, test, type Page } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";

const words = (page: Page) => page.locator("[data-word-reveal] [data-word]");
const colors = (page: Page) => words(page).evaluateAll((spans) => spans.map((span) => getComputedStyle(span).color));
const ink = (page: Page) => page.evaluate(() => {
  const probe = document.createElement("span");
  probe.style.color = "var(--ink)";
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
});

test.describe("About text fills in as you scroll", () => {
  test.beforeEach(async ({ page }) => {
    await new Opening(page).markSeen();
  });

  test("halfway in, some words are still muted; scrolled past, all are full ink", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Scroll-driven animations are measured in Chromium");
    const home = new HomePage(page);
    await home.goto();
    const paragraph = page.locator("[data-word-reveal]");
    await expect(words(page)).not.toHaveCount(0);
    const full = await ink(page);

    // Put the top of the paragraph near the bottom of the window.
    await paragraph.evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.85));
    await expect.poll(async () => (await colors(page)).some((color) => color !== full)).toBe(true);

    await paragraph.evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 80));
    await expect.poll(async () => (await colors(page)).every((color) => color === full)).toBe(true);
  });

  test("the paragraph still reads as one sentence to screen readers", async ({ page }) => {
    await new HomePage(page).goto();
    await expect(page.locator("[data-word-reveal]")).toHaveText(/^I'm a QA engineer with 2 years of experience\./);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("all words are full ink straight away", async ({ page }) => {
      await new HomePage(page).goto();
      const full = await ink(page);
      await page.locator("[data-word-reveal]").evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.85));
      expect((await colors(page)).every((color) => color === full)).toBe(true);
    });
  });
});

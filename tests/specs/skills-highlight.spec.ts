import site from "../data/site.json";
import { expect, test, type Page } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { Opening } from "../pages/Opening";

const playwrightSummary = "Playwright: used at PixaTeq, and in SauceDemo Test Automation and Healthcare Company Careers Portal.";
const states = (page: Page, attribute: "data-experience-name" | "data-project-name") =>
  page.locator(`[${attribute}]`).evaluateAll(
    (elements, name) => Object.fromEntries(elements.map((element) => [element.getAttribute(name), element.getAttribute("data-highlight")])),
    attribute,
  );

test.describe("Skill highlighting", () => {
  let home: HomePage;

  test.beforeEach(async ({ page }) => {
    await new Opening(page).markSeen();
    home = new HomePage(page);
    await home.goto();
    await home.skillsReady();
  });

  test("hovering a skill marks the jobs and projects where it was used and dims the rest", async ({ page }) => {
    await home.skillButton("Playwright").hover();

    await expect(home.skillSummary).toHaveText(playwrightSummary);
    const jobs = await states(page, "data-experience-name");
    expect(jobs["PixaTeq"]).toBe("match");
    expect(jobs["Cube Holdings"]).toBe("dim");
    const projects = await states(page, "data-project-name");
    expect(projects["SauceDemo Test Automation"]).toBe("match");
    expect(projects["Healthcare Company Careers Portal"]).toBe("match");
    expect(projects["W.E R.E.S.C.U.E Robot"]).toBe("dim");
  });

  test("keyboard focus does the same, and Escape clears it", async ({ page }) => {
    await home.skillButton("Playwright").focus();
    await expect(home.skillSummary).toHaveText(playwrightSummary);

    await page.keyboard.press("Escape");

    await expect(home.skillSummary).toHaveText("");
    expect(Object.values(await states(page, "data-experience-name")).every((state) => state === null)).toBe(true);
  });

  test("the skill name itself links to the tool's website, with no extra icon or hint text", async () => {
    await expect(home.skill("Playwright").getByRole("link")).toHaveCount(1);
    await expect(home.skillButton("Playwright")).toHaveAttribute("href", site.skillLinks.Playwright);
    await expect(home.section("skills")).not.toContainText("Hover over, focus or tap");
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("tapping a way of testing (which has no link) toggles the highlight", async ({ browserName }) => {
      test.skip(browserName === "firefox", "Firefox has no mobile emulation");
      const practice = home.skillButton("Functional testing");
      await practice.tap();
      await expect(home.skillSummary).toHaveText("Functional testing: used at Cube Holdings, Geobaco Offshore Sal. and Xpertbot.");
      await expect(practice).toHaveAttribute("aria-pressed", "true");

      await practice.tap();
      await expect(home.skillSummary).toHaveText("");
    });
  });
});

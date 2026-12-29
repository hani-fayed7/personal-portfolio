import site from "../data/site.json";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";

// What the home page says. How it moves is checked in journey.spec.ts and still.spec.ts.
test.describe("Home page", () => {
  test("all text is in the page the server sends, before any script runs", async ({ request }) => {
    const html = await (await request.get("/fly")).text();
    const page = html.slice(0, html.indexOf("self.__next_f")).replaceAll("&#x27;", "'").replaceAll("&amp;", "&").replaceAll("<!-- -->", "");
    for (const text of [
      site.name,
      site.roleLine,
      site.intro,
      site.education,
      ...site.languages,
      ...site.companies,
      ...Object.keys(site.skillLinks),
      ...site.skillsWithoutLinks,
      ...site.certifications,
      ...site.projects.map((project) => project.title),
      site.email,
    ])
      expect(page, text).toContain(text);
  });

  test("every job and project has its stop, in order, and the page ends with contact", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await expect(home.stops.getByRole("heading", { level: 2 })).toHaveText([
      "About me",
      ...site.companies,
      "Skills",
      "Certifications and training",
      ...site.projects.map((project) => project.title),
      "Contact me",
    ]);
  });

  test("opens with the name, role, intro and two actions", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await expect(home.name).toHaveText(site.name);
    await expect(home.opening.getByText(site.roleLine, { exact: true })).toBeVisible();
    await expect(home.opening.getByText(site.intro)).toBeVisible();
    await expect(home.opening.getByRole("link", { name: "Contact me" })).toHaveAttribute("href", "/fly/contact");
    await expect(home.opening.getByRole("link", { name: "Download my CV" })).toHaveAttribute("href", "/cv");
  });

  test("each project links to its own page", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    for (const project of site.projects) await expect(home.projectLink(project.title)).toHaveAttribute("href", `/fly/projects/${project.slug}`);
  });

  test("the last stop links to the form, email, LinkedIn, GitHub and the CV", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    const link = (name: string) => home.contact.getByRole("link", { name });
    await expect(link("Send a message")).toHaveAttribute("href", "/fly/contact");
    await expect(link(site.email)).toHaveAttribute("href", `mailto:${site.email}`);
    await expect(link("LinkedIn")).toHaveAttribute("href", site.linkedin);
    await expect(link("GitHub")).toHaveAttribute("href", site.github);
    await expect(link("Download my CV")).toHaveAttribute("href", "/cv");
  });

  test("shows no phone number, no location, no test results and no motion button", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    const text = await page.locator("body").innerText();
    for (const place of site.notShown) expect(text).not.toContain(place);
    expect(await page.content()).not.toMatch(/\+\d{3}[\s-]?\d{6,}/);
    await expect(home.header.navLink("Tests")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /motion/i })).toHaveCount(0);
  });
});

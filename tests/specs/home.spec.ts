import site from "../data/site.json";
import { expect, test } from "../fixtures";
import { CertificationsCarousel } from "../pages/CertificationsCarousel";
import { HomePage } from "../pages/HomePage";

test.describe("Home page", () => {
  let home: HomePage;

  test.beforeEach(async ({ page }) => {
    home = new HomePage(page);
    await home.goto();
  });

  test("opens with the name, role, intro and two actions", async () => {
    await expect(home.name).toHaveText(site.name);
    await expect(home.opening.getByText(site.roleLine, { exact: true })).toBeVisible();
    await expect(home.intro).toHaveText(site.intro);
    await expect(home.viewProjects).toHaveAttribute("href", "#projects");
    await expect(home.downloadCv).toHaveAttribute("href", "/cv");
  });

  test("shows the bio, education, languages and portrait", async () => {
    const about = home.section("about");
    await expect(about.getByRole("heading", { level: 2 })).toHaveText("About");
    await expect(about.getByText(site.education)).toBeVisible();
    for (const language of site.languages) await expect(about.getByText(language, { exact: false }).first()).toBeVisible();
    await expect(about.getByRole("img")).toHaveAttribute("alt", /Hani Fayed/);
  });

  test("lists every job, newest first", async () => {
    await expect(home.jobs()).toHaveCount(site.companies.length);
    for (const [index, company] of site.companies.entries()) {
      await expect(home.jobs().nth(index)).toContainText(company);
    }
  });

  test("does not say where Hani lives", async ({ page }) => {
    const text = await page.locator("body").innerText();
    for (const place of site.notShown) expect(text).not.toContain(place);
  });

  test("each tool and language shows its logo and links to its website", async () => {
    for (const [name, url] of Object.entries(site.skillLinks)) {
      await expect(home.skill(name).getByRole("link", { name, exact: true }), name).toHaveAttribute("href", url);
      await expect(home.skillButton(name).locator("svg"), `${name} has a logo`).toHaveCount(1);
    }
  });

  test("ways of testing are plain text, not links", async () => {
    for (const name of site.skillsWithoutLinks) {
      await expect(home.skill(name)).toBeVisible();
      await expect(home.skill(name).getByRole("link")).toHaveCount(0);
      await expect(home.skillButton(name)).toBeVisible();
    }
  });

  test("marks the featured project clearly and shows it first", async () => {
    const work = home.section("projects");
    const featured = work.getByRole("article").filter({ hasText: "Featured project" });
    await expect(featured).toHaveCount(1);
    await expect(featured.getByRole("heading", { level: 3 })).toHaveText(site.projects[0].title);
    await expect(featured.getByRole("link", { name: "Read the case study" })).toHaveAttribute("href", `/projects/${site.projects[0].slug}`);
    await expect(work.getByRole("article").first()).toContainText("Featured project");
    await expect(work.getByText("Featured project")).toHaveCount(1);
  });

  test("keeps project images on the project pages, not in the list", async () => {
    await expect(home.section("projects").getByRole("img")).toHaveCount(0);
  });

  test("gives every project the same heading size", async () => {
    const sizes = await home.section("projects").getByRole("heading", { level: 3 }).evaluateAll((headings) =>
      headings.map((heading) => getComputedStyle(heading).fontSize),
    );
    expect(new Set(sizes).size).toBe(1);
  });

  test("groups skills and lists certifications", async () => {
    const skills = home.section("skills");
    for (const group of site.skillGroups) {
      await expect(skills.getByRole("heading", { level: 3, name: group })).toBeVisible();
    }
    for (const certification of site.certifications) {
      await expect(skills.getByText(certification)).toBeVisible();
    }
  });

  test("calls the section Projects, never Work", async ({ page }) => {
    await expect(home.sectionHeading("projects")).toHaveText("Projects");
    // (Job descriptions may say "work"; headings, buttons and links never do.)
    await expect(page.getByRole("heading", { name: "Work", exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /\bwork\b/i })).toHaveCount(0);
  });

  test("shows the projects with SauceDemo first", async () => {
    const titles = home.section("projects").getByRole("heading", { level: 3 });
    await expect(titles).toHaveText(site.projects.map((project) => project.title));
    for (const project of site.projects) {
      await expect(home.projectLink(project.title)).toHaveAttribute("href", `/projects/${project.slug}`);
    }
  });

  test("has no section or menu link for test results", async () => {
    await expect(home.section("projects")).toBeVisible();
    await expect(home.section("tests")).toHaveCount(0);
    await expect(home.header.navLink("Tests")).toHaveCount(0);
  });

  test("links to email, LinkedIn and GitHub, and never shows a phone number", async ({ page }) => {
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: site.email })).toHaveAttribute("href", `mailto:${site.email}`);
    await expect(footer.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", site.linkedin);
    await expect(footer.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", site.github);
    for (const name of [site.email, "LinkedIn", "GitHub"]) {
      await expect(footer.getByRole("link", { name }).locator("svg"), `${name} has an icon`).toHaveCount(1);
    }
    expect(await page.content()).not.toMatch(/\+\d{3}[\s-]?\d{6,}/);
  });
});

test.describe("Certifications carousel", () => {
  test("shows each certification as a slide and moves with the buttons", async ({ page }) => {
    const home = new HomePage(page);
    const carousel = new CertificationsCarousel(page);
    await home.goto();
    await carousel.root.scrollIntoViewIfNeeded();

    await expect(carousel.root).toHaveAttribute("aria-roledescription", "carousel");
    await expect(carousel.slides).toHaveCount(site.certifications.length);
    await expect(carousel.slides.first()).toHaveAttribute("aria-label", `1 of ${site.certifications.length}`);
    for (const name of site.certifications) await expect(carousel.slide(name)).toHaveCount(1);
    await expect(carousel.previous).toBeDisabled();

    for (let clicks = 0; clicks < 10 && (await carousel.next.isEnabled()); clicks += 1) {
      await carousel.next.click();
      await page.waitForTimeout(400); // let the smooth scroll finish
    }
    await expect(carousel.next).toBeDisabled();

    await expect(carousel.slides.last()).toBeInViewport();
    await expect(carousel.previous).toBeEnabled();
  });
});

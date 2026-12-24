import type { Locator, Page } from "@playwright/test";
import { SiteHeader } from "./SiteHeader";

export class HomePage {
  readonly header: SiteHeader;
  readonly opening: Locator;
  readonly name: Locator;
  readonly intro: Locator;
  readonly viewProjects: Locator;
  readonly downloadCv: Locator;

  constructor(private readonly page: Page) {
    this.header = new SiteHeader(page);
    this.opening = page.getByRole("region", { name: "Hani Fayed" });
    this.name = page.getByRole("heading", { level: 1 });
    this.intro = page.getByTestId("intro");
    this.viewProjects = page.getByRole("link", { name: "View my projects" });
    this.downloadCv = page.getByRole("link", { name: "Download CV" });
  }

  async goto() {
    await this.page.goto("/");
  }

  section(id: string) {
    return this.page.locator(`section#${id}`);
  }

  sectionHeading(id: string) {
    return this.section(id).getByRole("heading", { level: 2 });
  }

  jobs() {
    return this.section("experience").getByRole("listitem").filter({ has: this.page.getByRole("heading", { level: 3 }) });
  }

  /** A skill by its exact name (so "Git" doesn't also match "GitHub"). */
  skill(name: string) {
    return this.section("skills").locator("[data-skill-id]").filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) });
  }

  /** Resolves once the skill highlighting is listening (the page is interactive). */
  async skillsReady() {
    await this.page.locator("[data-skill-summary][data-ready=true]").waitFor({ state: "attached" });
  }

  /** A skill's name: a link to the tool's website, or a button when it has none. Both highlight where it was used. */
  skillButton(name: string) {
    const skills = this.section("skills");
    return skills.getByRole("link", { name, exact: true }).or(skills.getByRole("button", { name, exact: true }));
  }

  /** The line that says where the highlighted skill was used (announced politely). */
  get skillSummary() {
    return this.page.locator("[data-skill-summary]");
  }

  projectLink(title: string) {
    return this.section("projects").getByRole("link", { name: title });
  }
}

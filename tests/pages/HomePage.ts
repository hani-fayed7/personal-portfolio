import type { Locator, Page } from "@playwright/test";
import { SiteHeader } from "./SiteHeader";

/** The previous design's home page, at /fly: a journey of stops along the blue line, each one a section of normal text. */
export class HomePage {
  readonly header: SiteHeader;
  readonly root: Locator;
  readonly name: Locator;
  readonly opening: Locator;
  readonly openingPanel: Locator;
  readonly intro: Locator;
  readonly downloadCv: Locator;
  readonly contact: Locator;
  readonly contactForm: Locator;
  readonly stops: Locator;
  /** The 3D world. */
  readonly scene: Locator;
  /** Where the tool that was pressed was used. */
  readonly skillUse: Locator;
  readonly bugNote: Locator;

  constructor(private readonly page: Page) {
    this.header = new SiteHeader(page);
    this.root = page.locator(".journey");
    this.name = page.getByRole("heading", { level: 1 });
    this.opening = page.locator("section#top");
    this.openingPanel = this.opening.locator("[data-panel]");
    this.intro = this.opening.locator("[data-intro]");
    this.downloadCv = this.opening.getByRole("link", { name: "Download my CV" });
    this.contact = page.locator("section#contact");
    this.contactForm = this.contact.getByRole("link", { name: "Send a message" });
    this.stops = this.root.locator("[data-stop]");
    this.scene = this.root.locator("canvas");
    this.skillUse = this.section("skills").getByRole("status");
    this.bugNote = this.root.locator("[data-bug-note]");
  }

  async goto(hash = "") {
    await this.page.goto(`/fly${hash}`);
  }

  /** Waits until the 3D world stands. */
  async ready() {
    await this.page.locator(".journey[data-ready]").waitFor({ timeout: 20_000 });
  }

  section(id: string) {
    return this.page.locator(`section#${id}`);
  }

  heading(id: string) {
    return this.section(id).getByRole("heading", { level: 2 });
  }

  stopFor(title: string) {
    return this.stops.filter({ has: this.page.getByRole("heading", { level: 2, name: title, exact: true }) });
  }

  projectLink(title: string) {
    return this.stopFor(title).getByRole("link", { name: "Open the project" });
  }

  /** A skill by its exact name (so "Git" doesn't also match "GitHub"). */
  skill(name: string) {
    return this.section("skills").getByRole("button", { name, exact: true });
  }

  /** The bug, wherever it is. It can only be pressed while it is in view. */
  get bug() {
    return this.page.getByRole("button", { name: "Catch the bug" });
  }

  /** The invisible buttons over the 3D objects in view. */
  get objects() {
    return this.root.locator("[data-spot]:not([data-away])");
  }

  /** Takes the graphics card away from the 3D world, as a browser can do at any time. */
  async loseGraphics() {
    await this.scene.evaluate((canvas: HTMLCanvasElement) => canvas.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext());
  }

  async sidewaysScroll() {
    return this.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  }
}

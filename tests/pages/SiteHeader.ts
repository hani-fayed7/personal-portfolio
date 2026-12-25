import type { Locator, Page } from "@playwright/test";

export class SiteHeader {
  readonly root: Locator;
  readonly homeLink: Locator;
  readonly menuButton: Locator;
  readonly nav: Locator;
  readonly contact: Locator;
  readonly themeButton: Locator;
  readonly skipLink: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByRole("banner");
    this.homeLink = this.root.getByRole("link", { name: "Hani Fayed, home" });
    this.menuButton = this.root.getByRole("button", { name: "Menu" });
    this.nav = page.getByRole("navigation", { name: "Main" });
    this.contact = this.root.getByRole("link", { name: "Contact me" });
    this.themeButton = this.root.getByRole("button", { name: /Switch to (dark|light) theme/ });
    this.skipLink = page.getByRole("link", { name: "Skip to content" });
  }

  navLink(label: string) {
    return this.nav.getByRole("link", { name: label, exact: true });
  }

  /** The menu link of the part of the journey that is in view. */
  get current() {
    return this.nav.locator("a[aria-current]");
  }

  async theme() {
    return this.page.locator("html").getAttribute("data-theme");
  }
}

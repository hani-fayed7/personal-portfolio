import type { Locator, Page } from "@playwright/test";

/** The home opening's decorative layers (hidden from screen readers). */
export class Opening {
  readonly outlines: Locator;
  readonly checks: Locator;

  constructor(private readonly page: Page) {
    this.outlines = page.locator("[data-check-outline]");
    this.checks = page.locator("[data-check-outline] [data-check-mark]");
  }

  /** Makes the next visit count as a repeat visit. */
  async markSeen() {
    await this.page.addInitScript(() => localStorage.setItem("hf-opening-seen", "1"));
  }
}

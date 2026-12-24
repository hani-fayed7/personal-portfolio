import type { Locator, Page } from "@playwright/test";

/** The home opening's decorative layers (hidden from screen readers). */
export class Opening {
  readonly outlines: Locator;
  readonly checks: Locator;

  constructor(private readonly page: Page) {
    this.outlines = page.locator("[data-check-outline]");
    this.checks = page.locator("[data-check-outline] [data-check-mark]");
  }

  /**
   * Records, from the very start of the page load, the most outlines and check marks
   * seen at once, so a short sequence can't finish before the test looks.
   */
  async record() {
    await this.page.addInitScript(() => {
      const seen = { outlines: 0, checks: 0, hidden: true };
      (window as unknown as { openingSeen: typeof seen }).openingSeen = seen;
      new MutationObserver(() => {
        seen.outlines = Math.max(seen.outlines, document.querySelectorAll("[data-check-outline]").length);
        seen.checks = Math.max(seen.checks, document.querySelectorAll("[data-check-outline] [data-check-mark]").length);
        // Every outline must sit inside a layer hidden from screen readers.
        document.querySelectorAll("[data-check-outline]").forEach((outline) => {
          if (!outline.closest("[aria-hidden=true]")) seen.hidden = false;
        });
      }).observe(document, { childList: true, subtree: true });
    });
    return () =>
      this.page.evaluate(() => (window as unknown as { openingSeen: { outlines: number; checks: number; hidden: boolean } }).openingSeen);
  }

  /** Makes the next visit count as a repeat visit. */
  async markSeen() {
    await this.page.addInitScript(() => localStorage.setItem("hf-opening-seen", "1"));
  }
}

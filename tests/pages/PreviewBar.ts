import type { Locator, Page } from "@playwright/test";

/** The bar shown on public pages while the admin previews drafts. */
export class PreviewBar {
  readonly root: Locator;
  readonly exit: Locator;

  constructor(page: Page) {
    this.root = page.getByRole("region", { name: "Preview" });
    this.exit = this.root.getByRole("link", { name: "Exit preview" });
  }
}

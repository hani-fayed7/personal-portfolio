import type { Locator, Page } from "@playwright/test";

/** The sheet over the journey with a project or job in full. */
export class DetailSheet {
  readonly root: Locator;
  readonly title: Locator;
  readonly close: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByRole("dialog");
    this.title = this.root.getByRole("heading", { level: 2 });
    this.close = this.root.getByRole("button", { name: "Close" });
  }

  part(name: string) {
    return this.root.getByRole("heading", { level: 3, name });
  }

  link(name: string) {
    return this.root.getByRole("link", { name });
  }

  /** Presses the page beside the sheet. */
  async pressOutside() {
    await this.page.mouse.click(20, 300);
  }
}

import type { Locator, Page } from "@playwright/test";

/** The "Tests on this website" section of the home page. */
export class TestsSection {
  readonly root: Locator;
  readonly result: Locator;
  readonly checks: Locator;
  readonly showAll: Locator;
  readonly runLink: Locator;

  constructor(page: Page) {
    this.root = page.locator("section#tests");
    this.result = this.root.getByTestId("run-result");
    this.checks = this.root.getByRole("listitem");
    this.showAll = this.root.getByText(/^Show all \d+ checks$/);
    this.runLink = this.root.getByRole("link", { name: "See this run on GitHub" });
  }

  check(title: string) {
    return this.checks.filter({ hasText: title });
  }
}

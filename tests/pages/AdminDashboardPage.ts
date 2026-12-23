import type { Locator, Page } from "@playwright/test";

export class AdminDashboardPage {
  readonly signedInAs: Locator;
  readonly signOut: Locator;

  constructor(private readonly page: Page) {
    this.signedInAs = page.getByText(/^Signed in as /);
    this.signOut = page.getByRole("button", { name: "Sign out" });
  }

  async goto() {
    await this.page.goto("/admin");
  }
}

import type { Locator, Page } from "@playwright/test";

export class ForgotPasswordPage {
  readonly email: Locator;
  readonly submit: Locator;
  readonly confirmation: Locator;

  constructor(private readonly page: Page) {
    this.email = page.getByLabel("Email");
    this.submit = page.getByRole("button", { name: "Send reset link" });
    this.confirmation = page.getByRole("main").getByRole("status");
  }

  async goto() {
    await this.page.goto("/admin/forgot-password");
  }

  async requestLink(email: string) {
    await this.email.fill(email);
    await this.submit.click();
  }
}

import type { Locator, Page } from "@playwright/test";

export class ResetPasswordPage {
  readonly newPassword: Locator;
  readonly repeat: Locator;
  readonly submit: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.newPassword = page.getByLabel("New password", { exact: true });
    this.repeat = page.getByLabel("Repeat the new password");
    this.submit = page.getByRole("button", { name: "Save new password" });
    this.error = page.getByRole("main").getByRole("alert");
  }

  async open(link: string) {
    await this.page.goto(link);
  }

  async choose(password: string, repeat = password) {
    await this.newPassword.fill(password);
    await this.repeat.fill(repeat);
    await this.submit.click();
  }
}

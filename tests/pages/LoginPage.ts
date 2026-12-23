import type { Locator, Page } from "@playwright/test";
import { AdminDashboardPage } from "./AdminDashboardPage";

export class LoginPage {
  readonly heading: Locator;
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;
  readonly forgotPassword: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "Sign in" });
    this.email = page.getByLabel("Email");
    this.password = page.getByLabel("Password", { exact: true });
    this.submit = page.getByRole("button", { name: "Sign in" });
    // Scoped to <main>: Next.js adds its own role="alert" route announcer to every page.
    this.error = page.getByRole("main").getByRole("alert");
    this.forgotPassword = page.getByRole("link", { name: "Forgot your password?" });
  }

  async goto() {
    await this.page.goto("/admin/login");
  }

  async signIn(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
  }

  /** Signs in and returns the dashboard, once it has loaded. */
  async signInAsAdmin(email: string, password: string) {
    await this.signIn(email, password);
    const dashboard = new AdminDashboardPage(this.page);
    await dashboard.signedInAs.waitFor();
    return dashboard;
  }
}

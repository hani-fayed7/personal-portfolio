import type { Locator, Page } from "@playwright/test";

export class ContactPage {
  readonly heading: Locator;
  readonly name: Locator;
  readonly email: Locator;
  readonly message: Locator;
  readonly trapField: Locator;
  readonly send: Locator;
  readonly success: Locator;
  readonly formError: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { level: 1, name: "Contact" });
    this.name = page.getByLabel("Name");
    this.email = page.getByLabel("Email");
    this.message = page.getByLabel("Message");
    this.trapField = page.locator('input[name="website"]');
    this.send = page.getByRole("button", { name: "Send message" });
    this.success = page.getByRole("main").getByRole("status");
    this.formError = page.getByRole("main").getByRole("alert");
  }

  async goto() {
    await this.page.goto("/fly/contact");
  }

  /** The error shown under a field, linked to it with aria-describedby. */
  errorFor(field: Locator) {
    return field.evaluate((element) => {
      const id = element.getAttribute("aria-describedby");
      return id ? (document.getElementById(id)?.textContent ?? "") : "";
    });
  }

  async fill({ name, email, message }: { name: string; email: string; message: string }) {
    await this.name.fill(name);
    await this.email.fill(email);
    await this.message.fill(message);
  }
}

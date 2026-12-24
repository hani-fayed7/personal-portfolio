import type { Locator, Page } from "@playwright/test";

/** The "Logo and icon" part of the Home and About page in the dashboard. */
export class BrandingSection {
  readonly root: Locator;
  readonly logoFile: Locator;
  readonly uploadLogo: Locator;
  readonly removeLogo: Locator;
  readonly iconFile: Locator;
  readonly uploadIcon: Locator;
  readonly removeIcon: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByRole("region", { name: "Logo and icon" });
    this.logoFile = this.root.getByLabel("New logo image (JPEG, PNG or WebP, up to 5 MB)");
    this.uploadLogo = this.root.getByRole("button", { name: "Upload logo" });
    this.removeLogo = this.root.getByRole("button", { name: "Remove logo image" });
    this.iconFile = this.root.getByLabel("New site icon (a square JPEG, PNG or WebP, up to 5 MB)");
    this.uploadIcon = this.root.getByRole("button", { name: "Upload icon" });
    this.removeIcon = this.root.getByRole("button", { name: "Remove icon" });
  }

  private answered() {
    return this.page.waitForResponse(
      (response) => response.request().method() === "POST" && "next-action" in response.request().headers(),
    );
  }

  /** Clicks and waits for the server's answer. */
  async press(control: Locator) {
    const answered = this.answered();
    await control.click();
    await answered;
  }

  async upload(input: Locator, submit: Locator, file: { name: string; mimeType: string; buffer: Buffer }) {
    await input.setInputFiles(file);
    await this.press(submit);
  }
}

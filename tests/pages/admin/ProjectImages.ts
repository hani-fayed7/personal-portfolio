import type { Locator, Page } from "@playwright/test";

/** The Images section of a project's edit page. */
export class ProjectImages {
  readonly section: Locator;
  readonly file: Locator;
  readonly alt: Locator;
  readonly add: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.section = page.getByRole("region", { name: "Images" });
    this.file = this.section.getByLabel("Upload a new image (JPEG, PNG or WebP, up to 5 MB)");
    this.alt = this.section.getByLabel("Description for screen readers");
    this.add = this.section.getByRole("button", { name: "Add image" });
    this.error = this.section.getByRole("alert");
  }

  /** Images attached to the project, in order. */
  images() {
    return this.section.getByRole("list", { name: "Project images" }).getByRole("listitem");
  }

  /** The library button that adds an uploaded image by its description. */
  fromLibrary(alt: string) {
    return this.section.getByRole("button", { name: `Add from library: ${alt}` });
  }

  handle(alt: string) {
    return this.section.getByRole("button", { name: `Reorder ${alt}` });
  }

  async moveWithKeyboard(alt: string, direction: "up" | "down") {
    await this.handle(alt).focus();
    await this.page.keyboard.press("Space");
    await this.page.waitForTimeout(150);
    await this.page.keyboard.press(direction === "up" ? "ArrowLeft" : "ArrowRight");
    await this.page.waitForTimeout(150);
    const saved = this.page.waitForResponse(
      (response) => response.request().method() === "POST" && "next-action" in response.request().headers(),
    );
    await this.page.keyboard.press("Space");
    await saved;
  }

  async addImage(file: { name: string; mimeType: string; buffer: Buffer }, alt: string) {
    await this.file.setInputFiles(file);
    await this.alt.fill(alt);
    await this.add.click();
  }
}

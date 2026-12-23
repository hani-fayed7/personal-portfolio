import type { Locator, Page } from "@playwright/test";

/** The Images section of a project's edit page. */
export class ProjectImages {
  readonly section: Locator;
  readonly file: Locator;
  readonly alt: Locator;
  readonly add: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    this.section = page.getByRole("region", { name: "Images" });
    this.file = this.section.getByLabel("Image (JPEG, PNG or WebP, up to 5 MB)");
    this.alt = this.section.getByLabel("Description for screen readers");
    this.add = this.section.getByRole("button", { name: "Add image" });
    this.error = this.section.getByRole("alert");
  }

  images() {
    return this.section.getByRole("listitem");
  }

  async addImage(file: { name: string; mimeType: string; buffer: Buffer }, alt: string) {
    await this.file.setInputFiles(file);
    await this.alt.fill(alt);
    await this.add.click();
  }
}

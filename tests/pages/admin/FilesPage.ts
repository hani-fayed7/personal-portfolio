import type { Locator, Page } from "@playwright/test";
import { AdminShell } from "./AdminShell";

export class FilesPage extends AdminShell {
  readonly cvFile: Locator;
  readonly replaceCv: Locator;
  readonly removeCv: Locator;
  readonly currentCv: Locator;
  readonly library: Locator;
  readonly imageFile: Locator;
  readonly imageAlt: Locator;
  readonly uploadImage: Locator;

  constructor(page: Page) {
    super(page);
    this.cvFile = page.getByLabel("New CV (PDF, up to 5 MB)");
    this.replaceCv = page.getByRole("button", { name: "Upload CV" });
    this.removeCv = page.getByRole("button", { name: "Remove CV" });
    this.currentCv = page.getByRole("region", { name: "CV" });
    this.library = page.getByRole("region", { name: "Image library" });
    this.imageFile = this.library.getByLabel("New image (JPEG, PNG or WebP, up to 5 MB)");
    this.imageAlt = this.library.getByLabel("Description for screen readers");
    this.uploadImage = this.library.getByRole("button", { name: "Upload image" });
  }

  async goto() {
    await this.page.goto("/admin/files");
  }

  private answered() {
    return this.page.waitForResponse(
      (response) => response.request().method() === "POST" && "next-action" in response.request().headers(),
    );
  }

  /** Uploads and waits for the server's answer (a confirmation or an error). */
  async uploadCv(file: { name: string; mimeType: string; buffer: Buffer }) {
    const answered = this.answered();
    await this.cvFile.setInputFiles(file);
    await this.replaceCv.click();
    await answered;
  }

  async uploadLibraryImage(file: { name: string; mimeType: string; buffer: Buffer }, alt: string) {
    const answered = this.answered();
    await this.imageFile.setInputFiles(file);
    await this.imageAlt.fill(alt);
    await this.uploadImage.click();
    await answered;
  }

  libraryImage(alt: string) {
    return this.library.getByRole("listitem").filter({ has: this.page.getByRole("img", { name: alt }) });
  }
}

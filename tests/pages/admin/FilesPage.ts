import type { Locator, Page } from "@playwright/test";
import { AdminShell } from "./AdminShell";

export class FilesPage extends AdminShell {
  readonly cvFile: Locator;
  readonly replaceCv: Locator;
  readonly removeCv: Locator;
  readonly currentCv: Locator;

  constructor(page: Page) {
    super(page);
    this.cvFile = page.getByLabel("New CV (PDF, up to 5 MB)");
    this.replaceCv = page.getByRole("button", { name: "Upload CV" });
    this.removeCv = page.getByRole("button", { name: "Remove CV" });
    this.currentCv = page.getByRole("region", { name: "CV" });
  }

  async goto() {
    await this.page.goto("/admin/files");
  }

  /** Uploads and waits for the server's answer (a confirmation or an error). */
  async uploadCv(file: { name: string; mimeType: string; buffer: Buffer }) {
    const answered = this.page.waitForResponse(
      (response) => response.request().method() === "POST" && "next-action" in response.request().headers(),
    );
    await this.cvFile.setInputFiles(file);
    await this.replaceCv.click();
    await answered;
  }
}

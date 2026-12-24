import type { Locator, Page } from "@playwright/test";
import { AdminShell } from "./AdminShell";

/** The dashboard's list of stored test runs. */
export class TestRunsPage extends AdminShell {
  constructor(page: Page) {
    super(page);
  }

  /** Opens the page and waits for its list (or the note that there are no runs). */
  async goto() {
    await this.page.goto("/admin/test-runs");
    await this.page.getByRole("main").getByRole("table").or(this.page.getByRole("main").getByText("No test runs yet.")).waitFor();
  }

  /** The row of the run that started at this time, as shown (for example "24 Dec 2026, 14:00 UTC"). */
  row(started: string): Locator {
    return this.page.getByRole("main").getByRole("row").filter({ hasText: started });
  }

  /** Deletes a run the way the admin does, which also takes it off the site. */
  async deleteRun(started: string) {
    await this.goto();
    const row = this.row(started);
    if ((await row.count()) === 0) return;
    await row.getByRole("button", { name: "Delete" }).click();
    await this.page.getByRole("dialog").getByRole("button", { name: "Yes, delete" }).click();
    await row.waitFor({ state: "detached" });
  }
}

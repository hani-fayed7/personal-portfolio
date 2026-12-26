import type { Locator, Page } from "@playwright/test";
import { AdminShell } from "./AdminShell";

export class ItemEditPage extends AdminShell {
  readonly saveDraft: Locator;
  readonly publish: Locator;
  readonly publishSaved: Locator;
  readonly unpublish: Locator;
  readonly preview: Locator;
  readonly delete: Locator;
  readonly discardDraft: Locator;
  readonly confirmDialog: Locator;

  constructor(page: Page) {
    super(page);
    this.saveDraft = page.getByRole("button", { name: "Save draft" });
    this.publish = page.getByRole("button", { name: "Publish", exact: true });
    this.publishSaved = page.getByRole("button", { name: "Publish the saved draft" });
    this.unpublish = page.getByRole("button", { name: "Unpublish" });
    this.preview = page.getByRole("link", { name: "Preview" });
    this.delete = page.getByRole("button", { name: "Delete", exact: true });
    this.discardDraft = page.getByRole("button", { name: "Discard draft" });
    this.confirmDialog = page.getByRole("dialog");
  }

  field(label: string) {
    return this.page.getByLabel(label, { exact: true });
  }

  status() {
    return this.page.getByRole("main").locator("span").filter({ hasText: /^(Published|Draft only|Unpublished changes)$/ }).first();
  }

  /** The error shown for a field, found through its aria-describedby. */
  errorFor(label: string) {
    return this.field(label).evaluate((element) =>
      (element.getAttribute("aria-describedby") ?? "")
        .split(" ")
        .map((id) => document.getElementById(id))
        .filter((node) => node?.id.endsWith("-error"))
        .map((node) => node?.textContent ?? "")
        .join(""),
    );
  }

  async fill(values: Record<string, string>) {
    // Typing before React has taken over the form can mix the new text with the old.
    await this.page.locator("form[data-ready]").first().waitFor();
    for (const [label, value] of Object.entries(values)) await this.field(label).fill(value);
  }

  async choose(label: string, option: string) {
    await this.page.locator("form[data-ready]").first().waitFor();
    await this.field(label).selectOption(option);
  }

  /** Saves and publishes the form. */
  async publishItem() {
    // Waits for the server's answer: an earlier "Published." may still be on screen.
    const answered = this.page.waitForResponse(
      (response) => response.request().method() === "POST" && "next-action" in response.request().headers(),
    );
    await this.publish.click();
    await answered;
    await this.page.getByRole("main").getByRole("status").filter({ hasText: "Published." }).waitFor();
  }

  async deleteItem() {
    await this.delete.click();
    const item = new URL(this.page.url()).pathname;
    await this.confirmDialog.getByRole("button", { name: "Yes, delete" }).click();
    // Back at the list: until then this page's own messages are still there.
    await this.page.waitForURL((url) => url.pathname !== item);
  }
}

import type { Locator, Page } from "@playwright/test";
import { AdminShell } from "./AdminShell";

export class MessagesPage extends AdminShell {
  readonly markRead: Locator;
  readonly markUnread: Locator;
  readonly reply: Locator;
  readonly body: Locator;

  constructor(page: Page) {
    super(page);
    this.markRead = page.getByRole("button", { name: "Mark as read" });
    this.markUnread = page.getByRole("button", { name: "Mark as unread" });
    this.reply = page.getByRole("link", { name: "Reply by email" });
    this.body = page.getByTestId("message-body");
  }

  async goto() {
    await this.page.goto("/admin/messages");
  }

  /** The list entry whose preview contains the text. */
  entry(text: string) {
    return this.page.getByRole("main").getByRole("listitem").filter({ hasText: text });
  }

  async deleteMessage() {
    await this.page.getByRole("button", { name: "Delete", exact: true }).click();
    await this.page.getByRole("dialog").getByRole("button", { name: "Yes, delete" }).click();
  }
}

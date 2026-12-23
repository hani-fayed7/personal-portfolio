import type { Page } from "@playwright/test";
import { AdminShell } from "./AdminShell";

export class ContentListPage extends AdminShell {
  constructor(page: Page, private readonly type: string) {
    super(page);
  }

  async goto() {
    await this.page.goto(`/admin/${this.type}`);
  }

  addButton() {
    return this.page.getByRole("link", { name: /^Add a / });
  }

  rows() {
    return this.page.getByRole("main").getByRole("listitem");
  }

  row(title: string) {
    return this.rows().filter({ has: this.page.getByRole("link", { name: title, exact: true }) });
  }

  async titles() {
    return this.rows().getByRole("link").allTextContents();
  }

  moveUp(title: string) {
    return this.page.getByRole("button", { name: `Move ${title} up` });
  }

  async open(title: string) {
    await this.page.getByRole("main").getByRole("link", { name: title, exact: true }).click();
  }
}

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

  /** Resolves when the server has answered the next action (the order is saved). */
  private saved() {
    return this.page.waitForResponse(
      (response) => response.request().method() === "POST" && "next-action" in response.request().headers(),
    );
  }

  /** The drag handle of an item. */
  handle(title: string) {
    return this.page.getByRole("button", { name: `Reorder ${title}` });
  }

  /** Keyboard reordering: pick up with Space, move with arrows, drop with Space. */
  async moveWithKeyboard(title: string, direction: "up" | "down", steps = 1) {
    // dnd-kit measures the list after the item is picked up, before it accepts arrow keys;
    // instant key presses (faster than any person) are otherwise lost.
    const pause = () => this.page.waitForTimeout(150);
    await this.handle(title).focus();
    await this.page.keyboard.press("Space");
    await pause();
    for (let step = 0; step < steps; step += 1) {
      await this.page.keyboard.press(direction === "up" ? "ArrowUp" : "ArrowDown");
      await pause();
    }
    const saved = this.saved();
    await this.page.keyboard.press("Space");
    await saved;
  }

  /** Mouse reordering: drag one item's handle onto another item's handle. */
  async dragOnto(title: string, target: string) {
    const from = await this.handle(title).boundingBox();
    const to = await this.handle(target).boundingBox();
    if (!from || !to) throw new Error("Drag handles are not visible");
    await this.page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await this.page.mouse.down();
    await this.page.mouse.move(from.x + from.width / 2, from.y + from.height / 2 + 12, { steps: 4 });
    await this.page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
    const saved = this.saved();
    await this.page.mouse.up();
    await saved;
  }

  async open(title: string) {
    await this.page.getByRole("main").getByRole("link", { name: title, exact: true }).click();
  }
}

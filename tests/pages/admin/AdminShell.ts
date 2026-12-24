import type { Locator, Page } from "@playwright/test";

/** The dashboard's frame: navigation, page heading and messages, shared by every admin page. */
export class AdminShell {
  readonly nav: Locator;
  readonly heading: Locator;
  readonly notice: Locator;
  readonly error: Locator;
  readonly signOut: Locator;

  constructor(protected readonly page: Page) {
    this.nav = page.getByRole("navigation", { name: "Dashboard" });
    this.heading = page.getByRole("heading", { level: 1 });
    // (dnd-kit adds its own status region for screen-reader announcements: skip it.)
    this.notice = page.getByRole("main").getByRole("status").and(page.locator(":not([id^=DndLiveRegion])"));
    this.error = page.getByRole("main").getByRole("alert");
    this.signOut = page.getByRole("button", { name: "Sign out" });
  }

  /** A menu link by its label. (Messages may add ", 3 unread" to its name.) */
  navLink(name: string) {
    // Firefox and Safari add a space before the comma.
    return this.nav.getByRole("link", { name: new RegExp(`^${name}( ?, ?\\d+ unread)?$`) });
  }
}

import type { Locator, Page } from "@playwright/test";

export class CertificationsCarousel {
  readonly root: Locator;
  readonly slides: Locator;
  readonly next: Locator;
  readonly previous: Locator;

  constructor(page: Page) {
    this.root = page.getByRole("region", { name: "Certifications" });
    this.slides = this.root.getByRole("group");
    this.next = this.root.getByRole("button", { name: "Next certifications" });
    this.previous = this.root.getByRole("button", { name: "Previous certifications" });
  }

  slide(name: string) {
    return this.slides.filter({ hasText: name });
  }
}

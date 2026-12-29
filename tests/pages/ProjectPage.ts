import type { Locator, Page } from "@playwright/test";

export class ProjectPage {
  readonly title: Locator;
  readonly suiteSquares: Locator;
  readonly suiteCaption: Locator;
  readonly images: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByRole("heading", { level: 1 });
    this.suiteSquares = page.getByTestId("suite-square");
    this.suiteCaption = page.getByText("An illustration of the suite's 64 tests, not a live run.");
    this.images = page.getByRole("main").getByRole("img");
  }

  async goto(slug: string) {
    await this.page.goto(`/fly/projects/${slug}`);
  }

  section(name: string) {
    return this.page.getByRole("region", { name });
  }

  link(name: string) {
    return this.page.getByRole("main").getByRole("link", { name });
  }
}

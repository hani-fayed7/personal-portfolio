import { randomUUID } from "node:crypto";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { PreviewBar } from "../pages/PreviewBar";
import { ProjectPage } from "../pages/ProjectPage";
import { ContentListPage } from "../pages/admin/ContentListPage";
import { ItemEditPage } from "../pages/admin/ItemEditPage";

test.describe("Publishing and preview", () => {
  test("preview can't be turned on without signing in", async ({ page }) => {
    await page.goto("/admin/preview?path=/fly");

    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(new PreviewBar(page).root).toHaveCount(0);
  });

  test("a new project: hidden as a draft, visible in preview, public once published, gone once unpublished", async ({
    adminPage,
    browser,
  }) => {
    const id = randomUUID().slice(0, 8);
    const title = `Test project ${id}`;
    const slug = `test-project-${id}`;
    const list = new ContentListPage(adminPage, "projects");
    const edit = new ItemEditPage(adminPage);
    const visitor = await browser.newPage();

    await list.goto();
    await list.addButton().click();
    await edit.fill({ Title: title, Address: slug, Summary: "A project made by an automated test." });
    await edit.saveDraft.click();
    await expect(edit.status()).toHaveText("Draft only");

    // Visitors see nothing of the draft.
    expect((await visitor.goto(`/fly/projects/${slug}`))?.status()).toBe(404);
    await new HomePage(visitor).goto();
    await expect(visitor.getByRole("main")).not.toContainText(title);

    // The admin can preview it.
    await edit.preview.click();
    await expect(adminPage).toHaveURL(new RegExp(`/fly/projects/${slug}$`));
    await expect(new ProjectPage(adminPage).title).toHaveText(title);
    const bar = new PreviewBar(adminPage);
    await expect(bar.root).toContainText("Previewing drafts");
    await bar.exit.click();
    // Back where the preview started: the project's page in the dashboard.
    await expect(adminPage).toHaveURL(/\/admin\/projects\/[0-9a-f-]{36}$/);
    await expect(edit.heading).toHaveText(title);
    expect((await adminPage.goto(`/fly/projects/${slug}`))?.status()).toBe(404);
    await expect(bar.root).toHaveCount(0);

    // Published: on the home page and at its address.
    await list.goto();
    await list.open(title);
    await edit.publishSaved.or(edit.publish).first().click();
    await expect(edit.status()).toHaveText("Published");
    await new HomePage(visitor).goto();
    await expect(new HomePage(visitor).projectLink(title)).toBeVisible();
    expect((await visitor.goto(`/fly/projects/${slug}`))?.status()).toBe(200);
    await expect(new ProjectPage(visitor).title).toHaveText(title);

    // Unpublished: gone again.
    await edit.unpublish.click();
    await expect(edit.status()).toHaveText("Draft only");
    expect((await visitor.goto(`/fly/projects/${slug}`))?.status()).toBe(404);

    await edit.deleteItem();
    await visitor.close();
  });

  for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
    test(`the preview bar stays above the header, ${viewport.width} pixels wide`, async ({ adminPage }) => {
      const home = new HomePage(adminPage);
      const bar = new PreviewBar(adminPage);
      await adminPage.setViewportSize(viewport);
      await adminPage.goto("/admin/preview?path=/fly");
      await expect(bar.root).toBeVisible();
      // Hidden until someone tabs to it, also over the bar.
      await expect(home.header.skipLink).toHaveCSS("opacity", "0");
      for (const stop of ["top", "projects"]) {
        await home.section(stop).evaluate((element) => element.scrollIntoView({ behavior: "instant" }));
        const [above, below] = [(await bar.root.boundingBox())!, (await home.header.root.boundingBox())!];
        expect(above.y).toBe(0);
        expect(above.height).toBeLessThan(80);
        expect(below.y).toBeCloseTo(above.height, 0);
        await expect(home.section(stop).getByRole("heading").first()).toBeInViewport();
      }
      await home.header.homeLink.click({ trial: true });
      expect(await home.sidewaysScroll()).toBeLessThanOrEqual(0);
      await bar.exit.click();
      await expect(bar.root).toHaveCount(0);
    });
  }

  test("a draft change to published content shows only in preview", async ({ adminPage, browser }) => {
    const list = new ContentListPage(adminPage, "languages");
    const edit = new ItemEditPage(adminPage);
    const visitor = await browser.newPage();
    const name = `Previewlang ${randomUUID().slice(0, 8)}`;

    await list.goto();
    await list.addButton().click();
    await edit.fill({ Language: name, Level: "Basic" });
    await edit.publishItem();
    await edit.fill({ Level: "Draft level" });
    await edit.saveDraft.click();
    await expect(edit.status()).toHaveText("Unpublished changes");

    await new HomePage(visitor).goto();
    await expect(new HomePage(visitor).section("about")).toContainText(`${name} (basic)`);

    await edit.preview.click();
    await expect(new HomePage(adminPage).section("about")).toContainText(`${name} (draft level)`);
    await new PreviewBar(adminPage).exit.click();
    await expect(adminPage).toHaveURL(/\/admin\/languages\/[0-9a-f-]{36}$/);
    await new HomePage(adminPage).goto();
    await expect(new HomePage(adminPage).section("about")).toContainText(`${name} (basic)`);

    await list.goto();
    await list.open(`${name} (Draft level)`);
    await edit.deleteItem();
    await visitor.close();
  });
});

import { expect, test } from "../fixtures";
import { BrandingSection } from "../pages/admin/BrandingSection";
import { ItemEditPage } from "../pages/admin/ItemEditPage";
import { SiteHeader } from "../pages/SiteHeader";
import { testJpeg } from "../support/files";

// The logo at the top left and the browser tab's icon are set on the Home and About page,
// and, like the rest of that page, show on the site once published.
test.describe("Logo and site icon", () => {
  test("the logo text can be changed, and goes live when published", async ({ adminPage, browser }) => {
    const edit = new ItemEditPage(adminPage);
    const visitor = await browser.newPage();
    const header = new SiteHeader(visitor);
    await adminPage.goto("/admin/site");
    await expect(edit.field("Logo text (optional)")).toHaveValue("HF");

    await edit.fill({ "Logo text (optional)": "QA" });
    await edit.saveDraft.click();
    await expect(edit.status()).toHaveText("Unpublished changes");
    await visitor.goto("/fly");
    await expect(header.homeLink).toHaveText(/^HF/);

    await edit.publishItem();
    await visitor.goto("/fly");
    await expect(header.homeLink).toHaveText(/^QA/);

    await edit.fill({ "Logo text (optional)": "HF" });
    await edit.publishItem();
    await visitor.goto("/fly");
    await expect(header.homeLink).toHaveText(/^HF/);
    await visitor.close();
  });

  test("a logo image replaces the text once published, and can be removed", async ({ adminPage, browser }) => {
    const edit = new ItemEditPage(adminPage);
    const branding = new BrandingSection(adminPage);
    const visitor = await browser.newPage();
    const header = new SiteHeader(visitor);
    await adminPage.goto("/admin/site");

    await branding.upload(branding.logoFile, branding.uploadLogo, { name: "logo.jpg", mimeType: "image/jpeg", buffer: await testJpeg() });
    await expect(branding.root.getByRole("status")).toHaveText("New logo saved to the draft. Publish Home and About to show it.");
    await expect(branding.root.getByRole("img", { name: "Current logo" })).toBeVisible();

    await adminPage.reload();
    await edit.publishItem();
    await visitor.goto("/fly");
    const logo = header.homeLink.locator("img");
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute("src", /^\/media\/[0-9a-f-]{36}$/);
    // The link keeps its name for screen readers; the picture itself is decoration.
    await expect(header.homeLink).toHaveAccessibleName("Hani Fayed, home");
    expect((await visitor.request.get((await logo.getAttribute("src"))!)).status()).toBe(200);

    await branding.press(branding.removeLogo);
    await edit.publishItem();
    await visitor.goto("/fly");
    await expect(header.homeLink.locator("img")).toHaveCount(0);
    await expect(header.homeLink).toHaveText(/^HF/);
    await visitor.close();
  });

  test("a site icon is used by the browser once published, and the default comes back when removed", async ({ adminPage, browser }) => {
    const edit = new ItemEditPage(adminPage);
    const branding = new BrandingSection(adminPage);
    const visitor = await browser.newPage();
    await visitor.goto("/fly");
    const iconLink = visitor.locator('head link[rel="icon"]');
    await expect(iconLink).toHaveAttribute("href", /^\/favicon\.ico/);
    const before = await visitor.request.get("/favicon.ico");
    expect(before.status()).toBe(200);
    expect(before.headers()["content-type"]).toMatch(/icon/);

    await adminPage.goto("/admin/site");
    await branding.upload(branding.iconFile, branding.uploadIcon, { name: "icon.jpg", mimeType: "image/jpeg", buffer: await testJpeg() });
    await expect(branding.root.getByRole("status")).toHaveText("New icon saved to the draft. Publish Home and About to show it.");
    expect((await visitor.request.get("/favicon.ico")).headers()["content-type"]).toMatch(/icon/);

    await adminPage.reload();
    await edit.publishItem();
    const after = await visitor.request.get("/favicon.ico");
    expect(after.status()).toBe(200);
    expect(after.headers()["content-type"]).toBe("image/jpeg");

    await branding.press(branding.removeIcon);
    await edit.publishItem();
    expect((await visitor.request.get("/favicon.ico")).headers()["content-type"]).toMatch(/icon/);
    await visitor.close();
  });
});

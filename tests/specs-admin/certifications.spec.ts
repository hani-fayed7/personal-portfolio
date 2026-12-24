import { randomUUID } from "node:crypto";
import { expect, test } from "../fixtures";
import { CertificationsCarousel } from "../pages/CertificationsCarousel";
import { HomePage } from "../pages/HomePage";
import { ContentListPage } from "../pages/admin/ContentListPage";
import { ItemEditPage } from "../pages/admin/ItemEditPage";
import { testJpeg } from "../support/files";

test.describe("Certification images and links", () => {
  test("a certification can show an image of the certificate and link to it", async ({ adminPage, browser }) => {
    const name = `Testcert ${randomUUID().slice(0, 8)}`;
    const list = new ContentListPage(adminPage, "certifications");
    const edit = new ItemEditPage(adminPage);
    await list.goto();
    await list.addButton().click();
    await edit.fill({ Name: name, "Issued by (optional)": "Test Academy", "Link to the certificate (optional)": "https://example.com/cert" });
    await edit.saveDraft.click();
    await expect(edit.status()).toHaveText("Draft only");

    const section = adminPage.getByRole("region", { name: "Certificate image" });
    await section.getByLabel("Certificate image (JPEG, PNG or WebP, up to 5 MB)").setInputFiles({ name: "cert.jpg", mimeType: "image/jpeg", buffer: await testJpeg() });
    await section.getByRole("button", { name: "Upload image" }).click();
    await expect(section.getByRole("img")).toBeVisible();
    await edit.publishItem();

    const visitor = await browser.newPage();
    await new HomePage(visitor).goto();
    const slide = new CertificationsCarousel(visitor).slide(name);
    await expect(slide.getByRole("img")).toHaveAttribute("alt", `${name} certificate`);
    await expect(slide.getByRole("link", { name: `View the ${name} certificate` })).toHaveAttribute("href", "https://example.com/cert");

    await edit.deleteItem();
    await visitor.close();
  });
});

import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { ContentListPage } from "../pages/admin/ContentListPage";
import { ItemEditPage } from "../pages/admin/ItemEditPage";

test.describe("Skill logos", () => {
  test("a new skill can use a built-in logo or an uploaded one", async ({ adminPage, browser }) => {
    const name = `Testtool ${randomUUID().slice(0, 8)}`;
    const list = new ContentListPage(adminPage, "skills");
    const edit = new ItemEditPage(adminPage);
    const visitor = await browser.newPage();
    const home = new HomePage(visitor);

    await list.goto();
    await list.addButton().click();
    await edit.fill({ Name: name });
    await edit.field("Group").selectOption("tools");
    await edit.field("Logo").selectOption("Docker");
    await edit.publishItem();

    await home.goto();
    await expect(home.skill(name).locator("svg")).toHaveCount(1);

    const logo = await sharp({ create: { width: 64, height: 64, channels: 4, background: "#0068c9" } }).png().toBuffer();
    const upload = adminPage.getByRole("region", { name: "Your own logo" });
    await upload.getByLabel("Logo image (PNG, JPEG or WebP, up to 5 MB)").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: logo });
    await upload.getByRole("button", { name: "Upload logo" }).click();
    await expect(upload.getByRole("img")).toBeVisible();
    await edit.publishSaved.click();
    await expect(edit.status()).toHaveText("Published");

    await home.goto();
    await expect(home.skill(name).getByRole("img")).toHaveCount(0); // decorative: hidden from screen readers
    await expect(home.skill(name).locator("img")).toHaveAttribute("src", /\/media\/|_next\/image/);
    await expect(home.skill(name).locator("svg")).toHaveCount(0);

    await edit.deleteItem();
    await visitor.close();
  });
});

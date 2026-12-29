import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { ItemEditPage } from "../pages/admin/ItemEditPage";

// The name is written in 3D letters. Another name must fit too, also in letters they don't have.
test.describe("Another name on the home page", () => {
  test.use({ viewport: { width: 1000, height: 640 } });

  for (const { name, in3d } of [
    { name: "Hani M. Fayed-Montgomery", in3d: true },
    { name: "هاني فايد", in3d: false },
  ]) {
    test(`"${name}" fits, and can be read`, async ({ adminPage }) => {
      test.slow();
      const edit = new ItemEditPage(adminPage);
      const home = new HomePage(adminPage);
      await adminPage.goto("/admin/site");
      await edit.fill({ Name: name });
      await edit.saveDraft.click();
      await expect(edit.status()).toHaveText("Unpublished changes");
      try {
        // The preview shows the draft; visitors never see this name.
        await adminPage.goto("/admin/preview?path=/fly");
        await home.ready();
        await expect(home.name).toHaveText(name);
        await expect(home.name).toHaveCSS("opacity", in3d ? "0" : "1");
        const wide = await home.name.evaluate((heading) => {
          const range = document.createRange();
          range.selectNodeContents(heading);
          return range.getBoundingClientRect().width / window.innerWidth;
        });
        expect(wide).toBeLessThan(0.95);
        expect(await home.sidewaysScroll()).toBeLessThanOrEqual(0);
      } finally {
        await adminPage.goto("/admin/site");
        await edit.discardDraft.click();
        await edit.confirmDialog.getByRole("button", { name: "Yes, discard" }).click();
        await expect(edit.status()).toHaveText("Published");
        await expect(edit.field("Name")).toHaveValue("Hani Fayed");
      }
    });
  }
});

import { randomUUID } from "node:crypto";
import site from "../data/site.json";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { ProjectPage } from "../pages/ProjectPage";
import { ContentListPage } from "../pages/admin/ContentListPage";
import { FilesPage } from "../pages/admin/FilesPage";
import { ItemEditPage } from "../pages/admin/ItemEditPage";
import { ProjectImages } from "../pages/admin/ProjectImages";
import { notAnImage, oversizedJpeg, testJpeg, testPdf } from "../support/files";

test.describe("Images, the CV, and Home and About", () => {
  test("images uploaded to the library can be added to a project and reordered by dragging", async ({ adminPage, browser }) => {
    const id = randomUUID().slice(0, 8);
    const firstAlt = `Library picture ${id}`;
    const secondAlt = `Uploaded picture ${id}`;
    const files = new FilesPage(adminPage);
    const list = new ContentListPage(adminPage, "projects");
    const edit = new ItemEditPage(adminPage);
    const images = new ProjectImages(adminPage);

    await files.goto();
    await files.uploadLibraryImage({ name: "library.jpg", mimeType: "image/jpeg", buffer: await testJpeg() }, firstAlt);
    await expect(files.libraryImage(firstAlt)).toContainText("not used");

    await list.goto();
    await list.addButton().click();
    await edit.fill({ Title: `Gallery project ${id}`, Address: `gallery-project-${id}`, Summary: "Has two pictures." });
    await edit.saveDraft.click();
    await expect(edit.status()).toHaveText("Draft only");

    await images.fromLibrary(firstAlt).click();
    await expect(images.images()).toHaveCount(1);
    await images.addImage({ name: "second.jpg", mimeType: "image/jpeg", buffer: await testJpeg() }, secondAlt);
    await expect(images.images()).toHaveCount(2);

    await images.moveWithKeyboard(secondAlt, "up");
    await adminPage.reload();
    await expect.poll(() => images.images().getByRole("img").evaluateAll((all) => all.map((img) => img.getAttribute("alt")))).toEqual([secondAlt, firstAlt]);

    await edit.publishItem();
    const visitor = await browser.newPage();
    const page = new ProjectPage(visitor);
    await page.goto(`gallery-project-${id}`);
    await expect.poll(() => page.images.evaluateAll((all) => all.map((img) => img.getAttribute("alt")))).toEqual([secondAlt, firstAlt]);

    await edit.deleteItem();
    await visitor.close();
  });


  test("a project image is added with a description and shown once published", async ({ adminPage, browser }) => {
    const id = randomUUID().slice(0, 8);
    const alt = `A blue test picture ${id}`;
    const list = new ContentListPage(adminPage, "projects");
    const edit = new ItemEditPage(adminPage);
    const images = new ProjectImages(adminPage);
    await list.goto();
    await list.addButton().click();
    await edit.fill({ Title: `Image project ${id}`, Address: `image-project-${id}`, Summary: "Has a picture." });
    await edit.saveDraft.click();
    await expect(edit.status()).toHaveText("Draft only");

    await images.addImage({ name: "notes.jpg", mimeType: "image/jpeg", buffer: notAnImage() }, alt);
    await expect(images.error).toHaveText("This file isn't a JPEG, PNG or WebP image.");
    await images.addImage({ name: "huge.jpg", mimeType: "image/jpeg", buffer: oversizedJpeg() }, alt);
    await expect(images.error).toHaveText("The file is larger than 5 MB.");
    await images.addImage({ name: "photo.jpg", mimeType: "image/jpeg", buffer: await testJpeg() }, "");
    await expect(images.error).toHaveText("Describe the image for people who can't see it.");

    await images.addImage({ name: "photo.jpg", mimeType: "image/jpeg", buffer: await testJpeg() }, alt);
    await expect(images.images()).toHaveCount(1);
    await expect(images.images().getByRole("img")).toHaveAttribute("alt", alt);

    await edit.publishItem();
    await expect(edit.status()).toHaveText("Published");
    const visitor = await browser.newPage();
    await new ProjectPage(visitor).goto(`image-project-${id}`);
    await expect(new ProjectPage(visitor).images).toHaveCount(1);
    await expect(new ProjectPage(visitor).images).toHaveAttribute("alt", alt);

    await images.images().getByRole("button", { name: "Remove" }).click();
    await expect(images.images()).toHaveCount(0);
    await edit.deleteItem();
    await visitor.close();
  });

  test("the CV can be replaced, removed and put back", async ({ adminPage, browser, request }) => {
    const files = new FilesPage(adminPage);
    const marker = `cv-${randomUUID()}`;
    await files.goto();

    await files.uploadCv({ name: "notes.pdf", mimeType: "application/pdf", buffer: notAnImage() });
    await expect(files.error).toHaveText("The CV must be a PDF file.");

    await files.uploadCv({ name: "new-cv.pdf", mimeType: "application/pdf", buffer: testPdf(marker) });
    await expect(files.notice).toHaveText("New CV uploaded. It's live now.");
    expect((await (await request.get("/cv")).body()).toString()).toContain(marker);

    await files.removeCv.click();
    await adminPage.getByRole("dialog").getByRole("button", { name: "Yes, remove" }).click();
    await expect(files.currentCv).toContainText("No CV uploaded. The Download CV button is hidden.");
    const visitor = await browser.newPage();
    await new HomePage(visitor).goto();
    await expect(new HomePage(visitor).downloadCv).toHaveCount(0);
    expect((await request.get("/cv")).status()).toBe(404);

    await files.uploadCv({ name: "cv.pdf", mimeType: "application/pdf", buffer: testPdf("restored") });
    await new HomePage(visitor).goto();
    await expect(new HomePage(visitor).downloadCv).toBeVisible();
    await visitor.close();
  });

  test("Home and About changes stay a draft until published", async ({ adminPage, browser }) => {
    const edit = new ItemEditPage(adminPage);
    const changed = `${site.intro} (edited by a test)`;
    const visitor = await browser.newPage();
    const home = new HomePage(visitor);
    await adminPage.goto("/admin/site");

    await edit.fill({ Intro: changed });
    await edit.saveDraft.click();
    await expect(edit.status()).toHaveText("Unpublished changes");
    await home.goto();
    await expect(home.intro).toHaveText(site.intro);

    await edit.publishItem();
    await home.goto();
    await expect(home.intro).toHaveText(changed);

    await edit.fill({ Intro: site.intro });
    await edit.publishItem();
    await home.goto();
    await expect(home.intro).toHaveText(site.intro);
    await visitor.close();
  });
});

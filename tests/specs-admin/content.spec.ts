import { randomUUID } from "node:crypto";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";
import { ContentListPage } from "../pages/admin/ContentListPage";
import { ItemEditPage } from "../pages/admin/ItemEditPage";

const marker = () => randomUUID().slice(0, 8);

test.describe("Editing content", () => {
  test("a new item goes from draft to published to changed, and visitors only ever see the published copy", async ({
    adminPage,
    browser,
  }) => {
    const name = `Testlang ${marker()}`;
    const list = new ContentListPage(adminPage, "languages");
    const edit = new ItemEditPage(adminPage);
    const visitor = await browser.newPage();
    const home = new HomePage(visitor);
    const about = home.section("about");

    await list.goto();
    await list.addButton().click();
    await edit.fill({ Language: name, Level: "Basic" });
    await edit.saveDraft.click();
    await expect(edit.notice).toHaveText("Draft saved.");
    await expect(edit.status()).toHaveText("Draft only");
    await home.goto();
    await expect(about).not.toContainText(name);

    await edit.publishItem();
    await expect(edit.status()).toHaveText("Published");
    await home.goto();
    await expect(about).toContainText(`${name} (basic)`);

    await edit.fill({ Level: "Advanced" });
    await edit.saveDraft.click();
    await expect(edit.status()).toHaveText("Unpublished changes");
    await home.goto();
    await expect(about).toContainText(`${name} (basic)`);
    await expect(about).not.toContainText(`${name} (advanced)`);

    await edit.publishSaved.click();
    await expect(edit.status()).toHaveText("Published");
    await home.goto();
    await expect(about).toContainText(`${name} (advanced)`);

    await edit.unpublish.click();
    await expect(edit.status()).toHaveText("Draft only");
    await home.goto();
    await expect(about).not.toContainText(name);

    await edit.deleteItem();
    await visitor.close();
  });

  test("unpublished changes can be discarded, going back to the published version", async ({ adminPage }) => {
    const name = `Discardlang ${marker()}`;
    const list = new ContentListPage(adminPage, "languages");
    const edit = new ItemEditPage(adminPage);
    await list.goto();
    await list.addButton().click();
    await edit.fill({ Language: name, Level: "Basic" });
    await edit.publishItem();
    await expect(edit.discardDraft).toHaveCount(0);

    await edit.fill({ Level: "Changed my mind" });
    await edit.saveDraft.click();
    await expect(edit.status()).toHaveText("Unpublished changes");

    await edit.discardDraft.click();
    await expect(edit.confirmDialog).toContainText(`Discard the draft of “${name} (Changed my mind)”?`);
    await edit.confirmDialog.getByRole("button", { name: "Yes, discard" }).click();

    await expect(edit.status()).toHaveText("Published");
    await expect(edit.field("Level")).toHaveValue("Basic");
    await edit.deleteItem();
  });

  test("deleting asks first, and Cancel keeps the item", async ({ adminPage }) => {
    const name = `Testcert ${marker()}`;
    const list = new ContentListPage(adminPage, "certifications");
    const edit = new ItemEditPage(adminPage);
    await list.goto();
    await list.addButton().click();
    await edit.fill({ Name: name });
    await edit.saveDraft.click();
    await expect(edit.status()).toHaveText("Draft only");

    await edit.delete.click();
    await expect(edit.confirmDialog).toContainText(`Delete “${name}”?`);
    await edit.confirmDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(edit.confirmDialog).toBeHidden();
    await list.goto();
    await expect(list.row(name)).toHaveCount(1);

    await list.open(name);
    await edit.deleteItem();
    await expect(adminPage).toHaveURL(/\/admin\/certifications\?notice=deleted$/);
    await expect(list.notice).toHaveText("Deleted.");
    await expect(list.row(name)).toHaveCount(0);
  });

  test("Escape closes the delete question, also after the magnifier has been over the page", async ({ adminPage }) => {
    const name = `Testcert ${marker()}`;
    const list = new ContentListPage(adminPage, "certifications");
    const edit = new ItemEditPage(adminPage);
    await list.goto();
    await list.addButton().click();
    await edit.fill({ Name: name });
    await edit.saveDraft.click();
    await expect(edit.status()).toHaveText("Draft only");

    // Over empty space the pointer is a magnifier holding a copy of the page.
    await adminPage.mouse.move(700, 500);
    await adminPage.mouse.move(720, 520, { steps: 5 });
    await expect(adminPage.locator("[data-magnifier-lens]")).toHaveCSS("display", "block");
    await edit.delete.click();
    await expect(edit.confirmDialog).toBeVisible();
    await adminPage.keyboard.press("Escape");
    await expect(edit.confirmDialog).toBeHidden();

    await edit.deleteItem();
    await expect(list.notice).toHaveText("Deleted.");
  });

  test("items are reordered by dragging, with the mouse or the keyboard, and the order is kept", async ({ adminPage }) => {
    const names = [`Testcert A ${marker()}`, `Testcert B ${marker()}`, `Testcert C ${marker()}`];
    const [first, second, third] = names;
    const list = new ContentListPage(adminPage, "certifications");
    const edit = new ItemEditPage(adminPage);
    for (const name of names) {
      await list.goto();
      await list.addButton().click();
      await edit.fill({ Name: name });
      await edit.saveDraft.click();
      await expect(edit.status()).toHaveText("Draft only");
    }
    const testOrder = async () => (await list.titles()).filter((title) => title.startsWith("Testcert"));
    await list.goto();

    await list.dragOnto(third, first);
    await expect.poll(testOrder).toEqual([third, first, second]);

    await list.moveWithKeyboard(third, "down", 2);
    await expect.poll(testOrder).toEqual([first, second, third]);

    await adminPage.reload();
    await expect.poll(testOrder).toEqual([first, second, third]);

    for (const name of names) {
      await list.goto();
      await list.open(name);
      await edit.deleteItem();
    }
  });

  test("missing and impossible values are explained", async ({ adminPage }) => {
    const list = new ContentListPage(adminPage, "experience");
    const edit = new ItemEditPage(adminPage);
    await list.goto();
    await list.addButton().click();

    await edit.saveDraft.click();
    await expect(edit.error).toHaveText("Check the highlighted fields.");
    await expect.poll(() => edit.errorFor("Role")).toBe("Fill in this field.");
    await expect.poll(() => edit.errorFor("Started")).toBe("Choose a month and year.");

    await edit.fill({ Role: "Tester", Company: "Test Co", Started: "2026-05", "Ended (optional)": "2026-01" });
    await edit.saveDraft.click();
    await expect.poll(() => edit.errorFor("Ended (optional)")).toBe("The end date is before the start date.");
    await expect.poll(() => edit.errorFor("Role")).toBe("");
    // What was typed is kept, so it can be corrected rather than retyped.
    await expect(edit.field("Role")).toHaveValue("Tester");
    await expect(edit.field("Company")).toHaveValue("Test Co");
    await expect(adminPage).toHaveURL(/\/admin\/experience\/new$/);
  });

  test("two projects can't share an address", async ({ adminPage }) => {
    const list = new ContentListPage(adminPage, "projects");
    const edit = new ItemEditPage(adminPage);
    await list.goto();
    await list.addButton().click();

    await edit.fill({ Title: "Copy", Address: "saucedemo-test-automation", Summary: "A copy." });
    await edit.saveDraft.click();

    await expect.poll(() => edit.errorFor("Address")).toBe("Another project already uses this address.");
    await expect(edit.field("Title")).toHaveValue("Copy");
    await expect(adminPage).toHaveURL(/\/admin\/projects\/new$/);
  });

  test("a skill remembers the jobs and projects it was used in", async ({ adminPage }) => {
    const name = `Testskill ${marker()}`;
    const list = new ContentListPage(adminPage, "skills");
    const edit = new ItemEditPage(adminPage);
    await list.goto();
    await list.addButton().click();
    await edit.fill({ Name: name, "Website (optional)": "https://example.com/" });
    await adminPage.getByRole("checkbox", { name: "QA Engineer, Cube Holdings" }).check();
    await adminPage.getByRole("checkbox", { name: "SauceDemo Test Automation" }).check();
    await edit.saveDraft.click();
    await expect(edit.status()).toHaveText("Draft only");

    await adminPage.reload();
    await expect(adminPage.getByRole("checkbox", { name: "QA Engineer, Cube Holdings" })).toBeChecked();
    await expect(adminPage.getByRole("checkbox", { name: "SauceDemo Test Automation" })).toBeChecked();
    await expect(adminPage.getByRole("checkbox", { name: "QA Automation Engineer, PixaTeq" })).not.toBeChecked();
    await edit.deleteItem();
  });

  test("the 3D object chosen for a job stands on the home page", async ({ adminPage, browser }) => {
    const company = `Testco ${marker()}`;
    const list = new ContentListPage(adminPage, "experience");
    const edit = new ItemEditPage(adminPage);
    await list.goto();
    await list.addButton().click();
    await edit.fill({ Role: "Tester", Company: company, Started: "2020-01", "What you did": "Tested things." });
    await expect(edit.field("3D object")).toHaveValue("");
    await edit.choose("3D object", "Rescue robot");
    await edit.publishItem();

    await adminPage.reload();
    await expect(edit.field("3D object")).toHaveValue("robot");
    const visitor = await browser.newPage();
    const home = new HomePage(visitor);
    await home.goto();
    await expect(home.stopFor(company)).toHaveAttribute("data-kind", "robot");
    await edit.choose("3D object", "Meeting room");
    await edit.publishItem();
    await home.goto();
    await expect(home.stopFor(company)).toHaveAttribute("data-kind", "meeting");
    await visitor.close();

    await edit.deleteItem();
    await expect(list.notice).toHaveText("Deleted.");
  });
});

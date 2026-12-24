import { randomUUID } from "node:crypto";
import contact from "../data/contact.json";
import { expect, test } from "../fixtures";
import { ContactPage } from "../pages/ContactPage";
import { MessagesPage } from "../pages/admin/MessagesPage";
import { expectHoverFeedback } from "../support/hover";

test.describe("Messages and test runs", () => {
  test("a message from the contact form can be read, marked and deleted", async ({ adminPage, browser }) => {
    const marker = randomUUID();
    const text = `Hello Hani, this is a test message. Ref ${marker}\nSecond line.`;
    const visitor = await browser.newPage();
    const form = new ContactPage(visitor);
    await form.goto();
    await form.fill({ ...contact.visitor, message: text });
    await form.send.click();
    await expect(form.success).toHaveText(contact.success);
    await visitor.close();

    const messages = new MessagesPage(adminPage);
    await messages.goto();
    const entry = messages.entry(marker);
    await expect(entry).toContainText(contact.visitor.name);
    await expect(entry).toContainText("Unread");

    await entry.getByRole("link").click();
    await expect(messages.heading).toHaveText(`Message from ${contact.visitor.name}`);
    await expect(messages.body).toHaveText(text);
    await expect(messages.reply).toHaveAttribute("href", new RegExp(`^mailto:${contact.visitor.email}`));

    await expectHoverFeedback(messages.markRead);
    await expectHoverFeedback(adminPage.getByRole("button", { name: "Delete", exact: true }));
    await expectHoverFeedback(messages.reply);
    await messages.markRead.click();
    await expect(messages.markUnread).toBeVisible();
    await messages.goto();
    await expect(messages.entry(marker)).not.toContainText("Unread");

    await messages.entry(marker).getByRole("link").click();
    await messages.markUnread.click();
    await expect(messages.markRead).toBeVisible();

    await messages.deleteMessage();
    await expect(adminPage).toHaveURL(/\/admin\/messages\?notice=deleted$/);
    await expect(messages.entry(marker)).toHaveCount(0);
  });

  test("the test runs page says when there are none yet", async ({ adminPage }) => {
    await adminPage.goto("/admin/test-runs");

    await expect(adminPage.getByRole("main")).toContainText("No test runs yet.");
  });
});

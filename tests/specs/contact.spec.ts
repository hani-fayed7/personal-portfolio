import { randomUUID } from "node:crypto";
import contact from "../data/contact.json";
import site from "../data/site.json";
import { expect, test } from "../fixtures";
import { ContactPage } from "../pages/ContactPage";
import { contactMessagesContaining } from "../support/database";
import { expectHoverFeedback } from "../support/hover";

const messageWith = (marker: string) => `Hello Hani, I'd like to talk about a QA role. Ref ${marker}`;

test.describe("Contact page", () => {
  let form: ContactPage;

  test.beforeEach(async ({ page }) => {
    form = new ContactPage(page);
    await form.goto();
  });

  test("shows the email address and profile links", async ({ page }) => {
    await expect(form.heading).toBeVisible();
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: site.email })).toHaveAttribute("href", `mailto:${site.email}`);
    await expect(main.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", site.linkedin);
    await expect(main.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", site.github);
  });

  test("an empty form explains every missing field", async () => {
    await form.send.click();

    expect(await form.errorFor(form.name)).toBe(contact.errors.name);
    expect(await form.errorFor(form.email)).toBe(contact.errors.email);
    expect(await form.errorFor(form.message)).toBe(contact.errors.message);
    await expect(form.name).toHaveAttribute("aria-invalid", "true");
    await expect(form.name).toBeFocused();
  });

  test("an invalid email and a short message are explained", async () => {
    await form.fill({ name: contact.visitor.name, email: contact.invalidEmail, message: "Hi" });
    await form.send.click();

    expect(await form.errorFor(form.email)).toBe(contact.errors.email);
    expect(await form.errorFor(form.message)).toBe(contact.errors.tooShort);
    expect(await form.errorFor(form.name)).toBe("");
  });

  test("a valid message is saved, then confirmed", async () => {
    const marker = randomUUID();
    await form.fill({ ...contact.visitor, message: messageWith(marker) });

    await form.send.click();

    await expect(form.success).toHaveText(contact.success);
    expect(await contactMessagesContaining(marker)).toEqual([contact.visitor]);
  });

  test("a bot that fills the hidden field is told it worked, but nothing is saved", async () => {
    const marker = randomUUID();
    await form.fill({ ...contact.visitor, message: messageWith(marker) });
    await form.trapField.fill("https://spam.example", { force: true });

    await form.send.click();

    await expect(form.success).toHaveText(contact.success);
    expect(await contactMessagesContaining(marker)).toEqual([]);
  });

  test("too many messages in an hour are refused", async ({ page }) => {
    const marker = randomUUID();
    for (let sent = 1; sent <= contact.messagesPerHour; sent += 1) {
      await form.goto();
      await form.fill({ ...contact.visitor, message: messageWith(`${marker}-${sent}`) });
      await form.send.click();
      await expect(form.success).toHaveText(contact.success);
    }

    await form.goto();
    await form.fill({ ...contact.visitor, message: messageWith(`${marker}-extra`) });
    await form.send.click();

    await expect(form.formError).toHaveText(contact.errors.rateLimited);
    expect(await contactMessagesContaining(`${marker}-extra`)).toEqual([]);
    await expect(page.getByRole("main").getByRole("status")).toHaveCount(0);
  });
});

test.describe("Contact form without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("still sends the message", async ({ page }) => {
    const form = new ContactPage(page);
    const marker = randomUUID();
    await form.goto();
    await form.fill({ ...contact.visitor, message: messageWith(marker) });

    await form.send.click();

    await expect(form.success).toHaveText(contact.success);
    expect(await contactMessagesContaining(marker)).toEqual([contact.visitor]);
  });
});

test.describe("Several visitors at once", () => {
  // Each visitor's hourly count is kept in the database; visitors writing at the same moment
  // must never block each other (MariaDB used to abort one of them with a deadlock).
  test("messages sent at the same moment from different visitors all go through", async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "Checked once, in Chromium");
    test.slow();
    const visitors = await Promise.all(
      // Six different visitors (addresses from the documentation range, unique to this run).
      Array.from({ length: 6 }, (_, index) =>
        browser.newContext({ javaScriptEnabled: false, extraHTTPHeaders: { "X-Forwarded-For": `198.51.${Date.now() % 250}.${index + 1}` } }),
      ),
    );
    const forms = await Promise.all(
      visitors.map(async (context) => {
        const form = new ContactPage(await context.newPage());
        await form.goto();
        await form.fill({ ...contact.visitor, message: messageWith(randomUUID()) });
        return form;
      }),
    );
    await Promise.all(forms.map((form) => form.send.click()));
    for (const form of forms) await expect(form.success).toHaveText(contact.success);
    await Promise.all(visitors.map((context) => context.close()));
  });
});

test.describe("Contact form details", () => {
  test("the message box counts characters as you type", async ({ page }) => {
    const form = new ContactPage(page);
    await form.goto();
    await expect(page.getByText("0 / 5000")).toBeVisible();

    await form.message.fill("Hello there");

    await expect(page.getByText("11 / 5000")).toBeVisible();
  });

  test("the send button responds to hover", async ({ page }) => {
    const form = new ContactPage(page);
    await form.goto();
    await expectHoverFeedback(form.send);
  });
});

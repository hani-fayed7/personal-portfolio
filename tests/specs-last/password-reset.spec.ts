import { admin, expect, test } from "../fixtures";
import { ForgotPasswordPage } from "../pages/ForgotPasswordPage";
import { ResetPasswordPage } from "../pages/ResetPasswordPage";
import { latestEmailTo } from "../support/mailbox";

// Runs after every browser project: a password reset signs out all other sessions.
test.describe("Password reset by email", () => {
  test("the admin can reset the password from the emailed link", async ({
    page,
    request,
    loginPage,
    adminPassword,
  }) => {
    const forgot = new ForgotPasswordPage(page);
    const reset = new ResetPasswordPage(page);
    const startedAt = new Date(Date.now() - 1000);

    await forgot.goto();
    await forgot.requestLink(admin.email);
    await expect(forgot.confirmation).toContainText("a reset link is on its way");

    const email = await latestEmailTo(request, admin.email, {
      subject: "Reset your password",
      after: startedAt,
    });
    const link = email.text.match(/https?:\/\/\S+/)?.[0];
    expect(link, "the email contains a link").toBeTruthy();

    await reset.open(link!);
    await reset.choose(adminPassword, "something-else-entirely");
    await expect(reset.error).toHaveText("The two passwords don't match.");

    // Reset to the same password so the rest of the suite keeps working.
    await reset.choose(adminPassword);
    await expect(page).toHaveURL(/\/admin\/login\?notice=password-reset$/);
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
      "Your password was changed. Sign in with the new one.",
    );

    const dashboard = await loginPage.signInAsAdmin(admin.email, adminPassword);
    await expect(dashboard.signedInAs).toBeVisible();
  });

  test("an unknown email gets the same answer, and no email is sent", async ({ page, request }) => {
    const forgot = new ForgotPasswordPage(page);
    const startedAt = new Date();

    await forgot.goto();
    await forgot.requestLink(admin.unknownEmail);

    await expect(forgot.confirmation).toContainText("a reset link is on its way");
    const response = await request.get(`${process.env.MAILPIT_URL ?? "http://127.0.0.1:8025"}/api/v1/search`, {
      params: { query: `to:"${admin.unknownEmail}"` },
    });
    const { messages } = (await response.json()) as { messages: { Created: string }[] };
    expect(messages.filter((message) => new Date(message.Created) >= startedAt)).toEqual([]);
  });
});

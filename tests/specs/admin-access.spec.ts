import { admin, expect, test } from "../fixtures";

test.describe("Admin access without signing in", () => {
  test("the dashboard redirects to the login page", async ({ page, loginPage }) => {
    await page.goto("/admin");

    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(loginPage.heading).toBeVisible();
  });

  test("a made-up session cookie does not open the dashboard", async ({ page, context, baseURL, loginPage }) => {
    await context.addCookies([
      { name: "better-auth.session_token", value: "made-up-token.signature", url: baseURL! },
    ]);

    await page.goto("/admin");

    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(loginPage.heading).toBeVisible();
  });

  test("public sign-up is turned off", async ({ request, page, loginPage }) => {
    const { name, email, password } = admin.signUpAttempt;

    const response = await request.post("/api/auth/sign-up/email", {
      data: { name, email, password },
    });
    expect(response.ok()).toBe(false);

    await loginPage.goto();
    await loginPage.signIn(email, password);
    await expect(loginPage.error).toHaveText("Email or password is incorrect.");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("creating users through the admin API needs a signed-in admin", async ({ request }) => {
    const { name, email, password } = admin.signUpAttempt;

    const response = await request.post("/api/auth/admin/create-user", {
      data: { name, email, password, role: "admin" },
    });

    expect(response.status()).toBe(401);
  });
});

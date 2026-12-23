import { admin, expect, test } from "../fixtures";

test.describe("Admin login", () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test("the admin can sign in and sees the dashboard", async ({ loginPage, adminPassword, page }) => {
    const dashboard = await loginPage.signInAsAdmin(admin.email, adminPassword);

    await expect(page).toHaveURL(/\/admin$/);
    await expect(dashboard.signedInAs).toHaveText(`Signed in as ${admin.email}`);
  });

  test("a wrong password shows a clear error", async ({ loginPage }) => {
    await loginPage.signIn(admin.email, admin.wrongPassword);

    await expect(loginPage.error).toHaveText("Email or password is incorrect.");
  });

  test("an unknown email shows the same error", async ({ loginPage }) => {
    await loginPage.signIn(admin.unknownEmail, admin.wrongPassword);

    await expect(loginPage.error).toHaveText("Email or password is incorrect.");
  });

  test("repeated wrong passwords are blocked for a while", async ({ loginPage }) => {
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await loginPage.signIn(admin.email, admin.wrongPassword);
      await expect(loginPage.error).toHaveText("Email or password is incorrect.");
    }

    await loginPage.signIn(admin.email, admin.wrongPassword);

    await expect(loginPage.error).toHaveText("Too many attempts. Try again in a minute.");
  });

  test("the admin can sign out", async ({ loginPage, adminPassword, page }) => {
    const dashboard = await loginPage.signInAsAdmin(admin.email, adminPassword);

    await dashboard.signOut.click();

    await expect(page).toHaveURL(/\/admin\/login$/);
    await dashboard.goto();
    await expect(page).toHaveURL(/\/admin\/login$/);
  });
});

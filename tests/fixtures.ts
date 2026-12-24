import { test as base, type Page } from "@playwright/test";
import admin from "./data/admin.json";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { LoginPage } from "./pages/LoginPage";

type Fixtures = {
  /** A page already signed in as the admin. */
  adminPage: Page;
  loginPage: LoginPage;
  dashboardPage: AdminDashboardPage;
  adminPassword: string;
};

let ipCounter = 0;

export const test = base.extend<Fixtures>({
  // Each test gets its own client IP, so login rate limits don't leak between tests.
  extraHTTPHeaders: async ({}, use, testInfo) => {
    ipCounter += 1;
    await use({ "x-forwarded-for": `10.${testInfo.workerIndex % 250}.${Math.floor(ipCounter / 250)}.${ipCounter % 250}` });
  },
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  adminPage: async ({ page, adminPassword, baseURL }, use) => {
    // Signs in through the login API (the login form has its own tests).
    const response = await page.request.post("/api/auth/sign-in/email", {
      data: { email: admin.email, password: adminPassword },
      headers: { origin: baseURL! },
    });
    if (!response.ok()) throw new Error(`Admin sign-in failed: ${response.status()} ${await response.text()}`);
    await use(page);
  },
  dashboardPage: async ({ page }, use) => use(new AdminDashboardPage(page)),
  adminPassword: async ({}, use) => {
    const password = process.env.ADMIN_PASSWORD;
    if (!password) throw new Error("ADMIN_PASSWORD is not set. Run `npm run setup`.");
    await use(password);
  },
});

export { admin };
export { expect, type Page } from "@playwright/test";

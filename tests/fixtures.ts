import { test as base } from "@playwright/test";
import admin from "./data/admin.json";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { LoginPage } from "./pages/LoginPage";

type Fixtures = {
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
  dashboardPage: async ({ page }, use) => use(new AdminDashboardPage(page)),
  adminPassword: async ({}, use) => {
    const password = process.env.ADMIN_PASSWORD;
    if (!password) throw new Error("ADMIN_PASSWORD is not set. Run `npm run setup`.");
    await use(password);
  },
});

export { admin };
export { expect } from "@playwright/test";

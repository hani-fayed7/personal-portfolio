import projects from "../data/projects.json";
import admin from "../data/admin.json";
import { expect, test } from "../fixtures";

// The same build, with the database unreachable (the second test server in
// playwright.config.ts). Published pages are served from the cache; anything that needs the
// database says so plainly instead of failing.
test.describe("When the database can't be reached", () => {
  for (const path of ["/", "/fly", "/fly/contact", `/fly/projects/${projects.saucedemo.slug}`]) {
    test(`${path} still loads from the cache`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText("This page couldn't load")).toHaveCount(0);
    });
  }

  test("the health check reports the database as unreachable", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(503);
    expect(await response.json()).toEqual({ status: "error", database: "unreachable" });
  });

  test("the CV download says it is unavailable for now", async ({ request }) => {
    const response = await request.get("/cv");
    expect(response.status()).toBe(503);
    expect(await response.text()).toContain("The CV can't be downloaded right now");
  });

  test("the browser tab still gets the default icon", async ({ request }) => {
    const response = await request.get("/favicon.ico");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/icon/);
  });

  test("the login page still opens", async ({ page }) => {
    const response = await page.goto("/admin/login");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  });

  test("the dashboard explains it can't load and offers a way back", async ({ page, adminPassword }) => {
    // Sign in on the working server (port 3100); localhost cookies also reach this one.
    const working = `http://localhost:${Number(process.env.TEST_PORT ?? 3100)}`;
    const signIn = await page.request.post(`${working}/api/auth/sign-in/email`, {
      data: { email: admin.email, password: adminPassword },
      headers: { origin: working },
    });
    expect(signIn.ok()).toBe(true);

    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "This page couldn't load" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to the site" })).toBeVisible();
  });
});

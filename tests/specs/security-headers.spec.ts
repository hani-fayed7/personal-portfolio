import projects from "../data/projects.json";
import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";

// Browsers enforce these headers; a page that breaks under its own policy would show it as a
// "securitypolicyviolation" event, which these checks collect.
const pages = ["/", "/fly", "/fly/contact", `/fly/projects/${projects.saucedemo.slug}`, "/admin/login"];

test.describe("Security headers", () => {
  for (const path of [...pages, "/api/health", "/favicon.ico"]) {
    test(`${path} is sent with the security headers`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });
      const headers = response.headers();
      const csp = headers["content-security-policy"] ?? "";
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("base-uri 'self'");
      expect(csp).toContain("form-action 'self'");
      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
      expect(headers["x-frame-options"]).toBe("DENY");
      expect(headers["permissions-policy"]).toContain("camera=()");
      expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
    });
  }

  for (const path of pages) {
    test(`${path} works under its own policy`, async ({ page }) => {
      await page.addInitScript(() => {
        const store = window as unknown as { violations: string[] };
        store.violations = [];
        document.addEventListener("securitypolicyviolation", (event) => store.violations.push(`${event.violatedDirective} ${event.blockedURI}`));
      });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      // Move the mouse and scroll, so the cursor, the lens and lazy parts load too.
      await page.mouse.move(600, 400, { steps: 3 });
      await page.mouse.wheel(0, 2000);
      await page.waitForTimeout(800);
      expect(await page.evaluate(() => (window as unknown as { violations: string[] }).violations)).toEqual([]);
    });
  }

  test("the dashboard works under its own policy", async ({ adminPage }) => {
    await adminPage.addInitScript(() => {
      const store = window as unknown as { violations: string[] };
      store.violations = [];
      document.addEventListener("securitypolicyviolation", (event) => store.violations.push(`${event.violatedDirective} ${event.blockedURI}`));
    });
    for (const path of ["/admin", "/admin/site", "/admin/files"]) {
      await adminPage.goto(path);
      await adminPage.waitForLoadState("networkidle");
      await adminPage.mouse.move(600, 400, { steps: 3 });
      await adminPage.waitForTimeout(300);
      expect(await adminPage.evaluate(() => (window as unknown as { violations: string[] }).violations), path).toEqual([]);
    }
  });

  test("the 3D world still draws under the policy", { tag: "@3d" }, async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await home.ready();
    await expect(home.scene).toHaveCount(1);
  });
});

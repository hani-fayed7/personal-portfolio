import { expect, test } from "@playwright/test";

test.describe("Health check", () => {
  test("reports the site and database as working", async ({ request }) => {
    const response = await request.get("/api/health");

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", database: "ok" });
  });

  test("is never cached", async ({ request }) => {
    const response = await request.get("/api/health");

    expect(response.headers()["cache-control"]).toContain("no-store");
  });
});

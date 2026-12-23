import { spawnSync } from "node:child_process";
import { expect, test } from "../fixtures";
import { countRows } from "../support/database";

// Node-only checks: run once, in the Chromium project.
test.describe("Starting content (npm run db:seed)", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "runs once");

  test("the CV content is loaded", async () => {
    expect(await countRows("experiences")).toBe(5);
    expect(await countRows("projects")).toBe(3);
    expect(await countRows("site_settings")).toBe(1);
  });

  test("running it again does not overwrite or duplicate content", async () => {
    const result = spawnSync("npm", ["run", "db:seed"], {
      env: process.env,
      encoding: "utf8",
      shell: process.platform === "win32",
    });

    expect(result.status).not.toBe(0);
    expect(result.stdout + result.stderr).toContain("Content already exists");
    expect(await countRows("experiences")).toBe(5);
    expect(await countRows("projects")).toBe(3);
  });
});

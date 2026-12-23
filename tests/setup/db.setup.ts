import { execSync } from "node:child_process";
import { test as setup } from "@playwright/test";

// Runs once before the browser projects: a clean test database with the
// schema, starting content and the admin account.
setup("prepare the test database", () => {
  const run = (script: string) => execSync(`npm run ${script}`, { stdio: "inherit", env: process.env });
  run("db:reset-test");
  run("db:migrate");
  run("db:seed");
  run("admin:create");
});

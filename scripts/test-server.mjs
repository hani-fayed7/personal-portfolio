// Used by Playwright's webServer: prepares the TEST database, then builds and
// starts the production server. The database must be ready before the build,
// because the build prerenders public pages from published content.
import { spawn, spawnSync } from "node:child_process";

const shell = process.platform === "win32";
function run(args) {
  const result = spawnSync("npm", ["run", ...args], { stdio: "inherit", shell, env: process.env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(["db:reset-test"]);
run(["db:migrate"]);
run(["db:seed"]);
run(["admin:create"]);
run(["build"]);

const server = spawn(process.execPath, ["scripts/start-standalone.mjs"], { stdio: "inherit", env: process.env });
server.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));

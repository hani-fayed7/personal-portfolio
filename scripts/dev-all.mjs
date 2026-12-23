// One command for local development:
// creates the local settings files if needed, starts MariaDB and Mailpit,
// applies database migrations, then runs the site at http://localhost:3000.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!existsSync(".env.local")) run("node", ["scripts/setup.mjs"]);
run("docker", ["compose", "up", "-d", "--wait"]);
run("npm", ["run", "db:migrate"]);

console.log("\nSite: http://localhost:3000   Email inbox (Mailpit): http://localhost:8025\n");
const dev = spawn("npm", ["run", "dev"], { stdio: "inherit", shell: process.platform === "win32" });
dev.on("exit", (code) => process.exit(code ?? 0));

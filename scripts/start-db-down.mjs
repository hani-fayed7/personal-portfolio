// The second test server: the same build as the first, started with the database address
// given in DATABASE_URL (an unreachable one, see playwright.config.ts). It waits until the
// first server answers, because that one builds the site.
import { spawn } from "node:child_process";

const first = process.env.WAIT_FOR_URL;
const deadline = Date.now() + 360_000;
while (first) {
  try {
    if ((await fetch(first)).ok) break;
  } catch {
    // Not up yet.
  }
  if (Date.now() > deadline) {
    console.error(`Gave up waiting for ${first}`);
    process.exit(1);
  }
  await new Promise((resolve) => setTimeout(resolve, 2000));
}

const server = spawn(process.execPath, ["scripts/start-standalone.mjs"], { stdio: "inherit", env: process.env });
server.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));

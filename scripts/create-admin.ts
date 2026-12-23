// One-time setup: creates the single admin account (info@hanifayed.me).
// Asks for the password in the terminal, or reads ADMIN_PASSWORD (used by tests and CI).
import { eq } from "drizzle-orm";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";

const ADMIN_EMAIL = "info@hanifayed.me";
const ADMIN_NAME = "Hani Fayed";

function askHidden(question: string): Promise<string> {
  const muted = new Writable({ write: (_chunk, _encoding, done) => done() });
  const rl = createInterface({ input: process.stdin, output: muted, terminal: true });
  process.stdout.write(question);
  return new Promise((resolve) =>
    rl.question("", (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    }),
  );
}

async function main() {
  // Imported here so a missing setting is reported before anything else happens.
  const { db, pool } = await import("../src/db/client");
  const { user } = await import("../src/db/schema");
  const { auth } = await import("../src/lib/auth");

  try {
    const existing = await db.select({ id: user.id }).from(user).where(eq(user.email, ADMIN_EMAIL));
    if (existing.length > 0) {
      console.error(`The admin account ${ADMIN_EMAIL} already exists. Use "Forgot your password?" to change its password.`);
      process.exitCode = 1;
      return;
    }

    let password = process.env.ADMIN_PASSWORD ?? "";
    if (!password) {
      password = await askHidden("New admin password (12+ characters): ");
      const repeat = await askHidden("Repeat the password: ");
      if (password !== repeat) throw new Error("The passwords don't match. Nothing was created.");
    }
    if (password.length < 12) throw new Error("The password must be at least 12 characters.");

    await auth.api.createUser({
      body: { email: ADMIN_EMAIL, name: ADMIN_NAME, password, role: "admin" },
    });
    console.log(`Created the admin account ${ADMIN_EMAIL}.`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

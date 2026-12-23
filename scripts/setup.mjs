// Creates .env.local (for `npm run dev:all`) and .env.test (for `npm run test:e2e`)
// with random local-only passwords and secrets. Existing files are never overwritten.
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const secret = (bytes = 32) => randomBytes(bytes).toString("base64url");
const dbPassword = secret(18);
const assets = resolve("..", "portfolio-assets");

const shared = {
  MARIADB_ROOT_PASSWORD: secret(18),
  MARIADB_DATABASE: "portfolio",
  MARIADB_USER: "portfolio",
  MARIADB_PASSWORD: dbPassword,
  SMTP_HOST: "127.0.0.1",
  SMTP_PORT: "1025",
  SMTP_SECURE: "false",
  SMTP_USER: "",
  SMTP_PASSWORD: "",
  MAIL_FROM: '"Hani Fayed <info@hanifayed.me>"',
};

const files = {
  ".env.local": {
    DATABASE_URL: `mysql://portfolio:${dbPassword}@127.0.0.1:3307/portfolio`,
    ...shared,
    BETTER_AUTH_SECRET: secret(),
    BETTER_AUTH_URL: "http://localhost:3000",
    SITE_URL: "http://localhost:3000",
    UPLOADS_DIR: resolve("uploads").replaceAll("\\", "/"),
    TEST_RESULTS_SECRET: secret(),
    SEED_ASSETS_DIR: existsSync(assets) ? assets.replaceAll("\\", "/") : "",
  },
  ".env.test": {
    DATABASE_URL: `mysql://portfolio:${dbPassword}@127.0.0.1:3307/portfolio_test`,
    ...shared,
    BETTER_AUTH_SECRET: secret(),
    BETTER_AUTH_URL: "http://localhost:3100",
    SITE_URL: "http://localhost:3100",
    UPLOADS_DIR: resolve(".test-uploads").replaceAll("\\", "/"),
    TEST_RESULTS_SECRET: secret(),
    SEED_ASSETS_DIR: "",
    ADMIN_PASSWORD: secret(18),
  },
};

if (existsSync(".env.local") !== existsSync(".env.test")) {
  console.error(
    "Only one of .env.local and .env.test exists. They share the database password,",
    "so delete the remaining one and run `npm run setup` again.",
  );
  process.exit(1);
}

for (const [file, values] of Object.entries(files)) {
  if (existsSync(file)) {
    console.log(`${file} already exists, leaving it as it is.`);
    continue;
  }
  const body = Object.entries(values)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  writeFileSync(file, `# Local only. Created by npm run setup. Do not commit.\n${body}\n`);
  console.log(`Created ${file}`);
}

// Applies pending migrations from ./drizzle. Safe to run repeatedly.
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import { getEnv } from "../src/lib/env";

async function main() {
  const connection = await mysql.createConnection({ uri: getEnv().DATABASE_URL });
  try {
    await migrate(drizzle(connection), { migrationsFolder: "./drizzle" });
    console.log("Database is up to date.");
  } finally {
    await connection.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

// Empties the test database. Refuses to touch any database whose name
// does not end in "_test", so it can never wipe real content.
import mysql from "mysql2/promise";
import { getEnv } from "../src/lib/env";

async function main() {
  const url = new URL(getEnv().DATABASE_URL);
  const database = url.pathname.slice(1);
  if (!database.endsWith("_test")) {
    throw new Error(`Refusing to reset "${database}": only databases ending in _test can be reset.`);
  }
  const connection = await mysql.createConnection({ uri: url.toString() });
  try {
    const [rows] = await connection.query<mysql.RowDataPacket[]>(
      "SELECT table_name AS name FROM information_schema.tables WHERE table_schema = ?",
      [database],
    );
    await connection.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const { name } of rows) await connection.query(`DROP TABLE \`${name}\``);
    await connection.query("SET FOREIGN_KEY_CHECKS = 1");
    console.log(`Emptied ${database} (${rows.length} tables dropped).`);
  } finally {
    await connection.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

import mysql from "mysql2/promise";

// Direct read access to the TEST database, for checks the UI can't show.
export async function countRows(table: string): Promise<number> {
  const url = process.env.DATABASE_URL ?? "";
  if (!new URL(url).pathname.endsWith("_test")) throw new Error("Tests may only read the _test database.");
  const connection = await mysql.createConnection({ uri: url });
  try {
    const [rows] = await connection.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM \`${table}\``,
    );
    return Number(rows[0].total);
  } finally {
    await connection.end();
  }
}

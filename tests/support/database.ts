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

async function withTestDb<T>(work: (connection: mysql.Connection) => Promise<T>): Promise<T> {
  const url = process.env.DATABASE_URL ?? "";
  if (!new URL(url).pathname.endsWith("_test")) throw new Error("Tests may only use the _test database.");
  const connection = await mysql.createConnection({ uri: url });
  try {
    return await work(connection);
  } finally {
    await connection.end();
  }
}

/** The published site settings, as the public pages see them. */
export async function publishedSiteSettings(): Promise<{ cvMediaId: string | null; portraitMediaId: string | null }> {
  return withTestDb(async (connection) => {
    const [rows] = await connection.query<mysql.RowDataPacket[]>(
      "SELECT published FROM site_settings WHERE id = 'site'",
    );
    return JSON.parse(rows[0].published);
  });
}

/** Adds a media row that no published content uses (as an unpublished upload would be). */
export async function insertUnusedMedia(id: string): Promise<void> {
  await withTestDb((connection) =>
    connection.query(
      "INSERT INTO media (id, kind, file_name, mime_type, size_bytes, alt_text, storage_key) VALUES (?, 'image', 'draft.jpg', 'image/jpeg', 1, '', ?)",
      [id, `${id}.jpg`],
    ),
  );
}

/** Contact messages whose text contains the given marker. */
export async function contactMessagesContaining(marker: string): Promise<{ name: string; email: string }[]> {
  return withTestDb(async (connection) => {
    const [rows] = await connection.query<mysql.RowDataPacket[]>(
      "SELECT name, email FROM contact_messages WHERE message LIKE ?",
      [`%${marker}%`],
    );
    return rows.map((row) => ({ name: row.name, email: row.email }));
  });
}

/** Removes a stored test run (and its checks) that a test created. */
export async function deleteTestRun(id: string): Promise<void> {
  await withTestDb((connection) => connection.query("DELETE FROM test_runs WHERE id = ?", [id]));
}

/** The stored checks of a run, in order. */
export async function testRunChecks(id: string): Promise<{ title: string; status: string }[]> {
  return withTestDb(async (connection) => {
    const [rows] = await connection.query<mysql.RowDataPacket[]>(
      "SELECT title, status FROM test_checks WHERE run_id = ? ORDER BY position",
      [id],
    );
    return rows.map((row) => ({ title: row.title, status: row.status }));
  });
}

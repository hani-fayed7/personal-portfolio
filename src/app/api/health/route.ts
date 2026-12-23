import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db/client";

const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  await connection();
  try {
    await db.execute(sql`SELECT 1`);
    return Response.json({ status: "ok", database: "ok" }, { headers: noStore });
  } catch {
    return Response.json(
      { status: "error", database: "unreachable" },
      { status: 503, headers: noStore },
    );
  }
}

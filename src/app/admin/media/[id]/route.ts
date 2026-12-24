import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { media } from "@/db/schema";
import { getAdminSession } from "@/lib/admin-guard";
import { serveStoredFile } from "@/lib/serve-file";

// Any uploaded file, drafts included, for the dashboard only.
export async function GET(_request: Request, context: RouteContext<"/admin/media/[id]">) {
  if (!(await getAdminSession())) return new Response("Not found", { status: 404 });
  const { id } = await context.params;
  const [file] = await db.select().from(media).where(eq(media.id, id));
  if (!file) return new Response("Not found", { status: 404 });
  return serveStoredFile(file, { "Cache-Control": "private, no-store" });
}

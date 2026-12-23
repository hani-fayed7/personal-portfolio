import { connection } from "next/server";
import { getPublishedMedia } from "@/content/public";
import { serveStoredFile } from "@/lib/serve-file";

// Files are stored under new ids when replaced, so a served id never changes.
export async function GET(_request: Request, context: RouteContext<"/media/[id]">) {
  await connection();
  const { id } = await context.params;
  const file = /^[0-9a-f-]{36}$/.test(id) ? await getPublishedMedia(id) : null;
  if (!file) return new Response("Not found", { status: 404 });
  return serveStoredFile(file, { "Cache-Control": "public, max-age=31536000, immutable" });
}

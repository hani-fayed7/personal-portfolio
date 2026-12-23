import { connection } from "next/server";
import { getPublishedMedia, getSite } from "@/content/public";
import { serveStoredFile } from "@/lib/serve-file";

// The current CV, always under the same address, so it must be re-checked on each download.
export async function GET() {
  await connection();
  const site = await getSite();
  const file = site?.cvMediaId ? await getPublishedMedia(site.cvMediaId) : null;
  if (!file) return new Response("Not found", { status: 404 });
  return serveStoredFile(file, {
    "Cache-Control": "no-cache",
    "Content-Disposition": 'attachment; filename="Hani-Fayed-CV.pdf"',
  });
}

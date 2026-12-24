import { connection } from "next/server";
import { getPublishedMedia, getSite } from "@/content/public";
import { serveStoredFile } from "@/lib/serve-file";

// The current CV, always under the same address, so it must be re-checked on each download.
export async function GET() {
  await connection();
  let file;
  try {
    const site = await getSite();
    file = site?.cvMediaId ? await getPublishedMedia(site.cvMediaId) : null;
  } catch (error) {
    console.error("The CV could not be looked up", error);
    return new Response("The CV can't be downloaded right now. Please try again in a few minutes.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "300" },
    });
  }
  if (!file) return new Response("Not found", { status: 404 });
  return serveStoredFile(file, {
    "Cache-Control": "no-cache",
    "Content-Disposition": 'attachment; filename="Hani-Fayed-CV.pdf"',
  });
}

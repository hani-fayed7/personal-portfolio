import { connection } from "next/server";
import { getPublishedMedia, getSite } from "@/content/public";
import { serveStoredFile } from "@/lib/serve-file";

// The browser tab's icon: the one uploaded on the dashboard's Home and About page once
// published, or the default icon. Always the same address, so it is re-checked on each visit.
export async function GET() {
  await connection();
  const site = await getSite();
  const file = site?.faviconMediaId ? await getPublishedMedia(site.faviconMediaId) : null;
  // A relative address: behind the host's proxy the request's own URL may be an internal one.
  if (!file) return new Response(null, { status: 307, headers: { Location: "/default-icon.ico", "Cache-Control": "no-cache" } });
  return serveStoredFile(file, { "Cache-Control": "no-cache" });
}

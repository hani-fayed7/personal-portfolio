import { isNotNull } from "drizzle-orm";
import { db } from "@/db/client";
import { projects } from "@/db/schema";

// Published project slugs, kept in memory briefly so proxy.ts can answer
// unknown project addresses with a real 404 before the page starts streaming.
const TTL_MS = 60_000;
// Kept on globalThis: proxy.ts and the dashboard actions may be bundled separately,
// and both must see the same list so "forget" after publishing reaches the proxy.
const store = globalThis as unknown as { projectSlugs?: { slugs: Set<string>; at: number } | null };

/** Published slugs, or null if the database can't be reached (then the page decides). */
export async function publishedProjectSlugs(): Promise<Set<string> | null> {
  const known = store.projectSlugs;
  if (known && Date.now() - known.at < TTL_MS) return known.slugs;
  try {
    const rows = await db.select({ published: projects.published }).from(projects).where(isNotNull(projects.published));
    const slugs = new Set(rows.flatMap((row) => (row.published ? [row.published.slug] : [])));
    store.projectSlugs = { slugs, at: Date.now() };
    return slugs;
  } catch {
    return null;
  }
}

/** Called after publishing so a new or renamed project is reachable at once. */
export function forgetProjectSlugs() {
  store.projectSlugs = null;
}

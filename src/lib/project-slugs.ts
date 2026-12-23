import { isNotNull } from "drizzle-orm";
import { db } from "@/db/client";
import { projects } from "@/db/schema";

// Published project slugs, kept in memory briefly so proxy.ts can answer
// unknown project addresses with a real 404 before the page starts streaming.
const TTL_MS = 60_000;
let known: { slugs: Set<string>; at: number } | null = null;

/** Published slugs, or null if the database can't be reached (then the page decides). */
export async function publishedProjectSlugs(): Promise<Set<string> | null> {
  if (known && Date.now() - known.at < TTL_MS) return known.slugs;
  try {
    const rows = await db.select({ slug: projects.slug }).from(projects).where(isNotNull(projects.published));
    known = { slugs: new Set(rows.map((row) => row.slug)), at: Date.now() };
    return known.slugs;
  } catch {
    return null;
  }
}

/** Called after publishing so a new or renamed project is reachable at once. */
export function forgetProjectSlugs() {
  known = null;
}

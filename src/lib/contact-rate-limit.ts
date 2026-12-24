import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { contactRateLimits } from "@/db/schema";

export const CONTACT_LIMIT = 5;
const WINDOW_MS = 60 * 60 * 1000;
/** A date as the datetime column stores it (UTC), for use inside raw SQL. */
const asColumn = (date: Date) => date.toISOString().replace("T", " ").replace("Z", "");

/**
 * Counts one message for this visitor. False once they have sent 5 in the past hour.
 *
 * One atomic upsert: a new visitor gets a row, an old window starts again at 1, otherwise
 * the count goes up. (A SELECT … FOR UPDATE first would lock the gap where a new visitor's
 * row goes, and two new visitors at once would then deadlock each other.)
 */
export async function takeContactSlot(ipHash: string, now = new Date()): Promise<boolean> {
  const windowOpen = asColumn(new Date(now.getTime() - WINDOW_MS));
  await db
    .insert(contactRateLimits)
    .values({ key: ipHash, count: 1, windowStart: now })
    .onDuplicateKeyUpdate({
      set: {
        // Both read the row's old window_start: count is assigned first.
        count: sql`IF(${contactRateLimits.windowStart} <= ${windowOpen}, 1, ${contactRateLimits.count} + 1)`,
        windowStart: sql`IF(${contactRateLimits.windowStart} <= ${windowOpen}, ${asColumn(now)}, ${contactRateLimits.windowStart})`,
      },
    });
  const [row] = await db.select({ count: contactRateLimits.count }).from(contactRateLimits).where(eq(contactRateLimits.key, ipHash));
  return (row?.count ?? 1) <= CONTACT_LIMIT;
}

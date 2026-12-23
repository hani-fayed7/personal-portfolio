import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { contactRateLimits } from "@/db/schema";

export const CONTACT_LIMIT = 5;
const WINDOW_MS = 60 * 60 * 1000;

/** Counts one message for this visitor. False once they have sent 5 in the past hour. */
export async function takeContactSlot(ipHash: string, now = new Date()): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(contactRateLimits).where(eq(contactRateLimits.key, ipHash)).for("update");
    if (!row || now.getTime() - row.windowStart.getTime() >= WINDOW_MS) {
      await tx
        .insert(contactRateLimits)
        .values({ key: ipHash, count: 1, windowStart: now })
        .onDuplicateKeyUpdate({ set: { count: 1, windowStart: now } });
      return true;
    }
    if (row.count >= CONTACT_LIMIT) return false;
    await tx.update(contactRateLimits).set({ count: row.count + 1 }).where(eq(contactRateLimits.key, ipHash));
    return true;
  });
}

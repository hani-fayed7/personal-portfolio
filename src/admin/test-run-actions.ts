"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { TEST_RUNS_TAG } from "@/content/public";
import { db } from "@/db/client";
import { testRuns } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-guard";
import { publicContentChanged } from "./content-changed";

/** Deletes a stored run (its checks go with it); the site then shows the run before it. */
export async function deleteTestRun(id: string) {
  await requireAdmin();
  await db.delete(testRuns).where(eq(testRuns.id, id));
  publicContentChanged(TEST_RUNS_TAG);
  refresh();
}

import { randomUUID } from "node:crypto";
import { desc, inArray } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { after, connection } from "next/server";
import { SETTLE_MS } from "@/admin/content-changed";
import { TEST_RUNS_TAG } from "@/content/public";
import { db } from "@/db/client";
import { testChecks, testRuns } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { parseTestRun, secretMatches } from "@/lib/test-results";

// Where the Playwright reporter sends each run (tests/support/results-reporter.ts). It is
// the only way results reach the site: only the shared secret is accepted, and only a run
// whose counts match its checks. Viewing the site never starts a run.

const MAX_BYTES = 512 * 1024;
const KEEP_RUNS = 50;
const noStore = { "Cache-Control": "no-store" };
const answer = (status: number, body: object) => Response.json(body, { status, headers: noStore });

export async function POST(request: Request) {
  await connection();
  const secret = getEnv().TEST_RESULTS_SECRET;
  if (!secretMatches(request.headers.get("authorization"), secret)) return answer(401, { error: "Not allowed." });

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return answer(413, { error: "The run is too large." });
  const text = await request.text();
  if (text.length > MAX_BYTES) return answer(413, { error: "The run is too large." });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return answer(400, { error: "The body must be JSON." });
  }
  const parsed = parseTestRun(body);
  if (!parsed.ok) return answer(400, { error: parsed.error });

  const { checks, ...run } = parsed.run;
  const id = randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(testRuns).values({
      id,
      environment: run.environment,
      suite: run.suite,
      status: run.status,
      browsers: run.browsers,
      startedAt: new Date(run.startedAt),
      durationMs: run.durationMs,
      passed: run.passed,
      failed: run.failed,
      flaky: run.flaky,
      skipped: run.skipped,
      commitSha: run.commitSha ?? null,
      runUrl: run.runUrl ?? null,
      reportUrl: run.reportUrl ?? null,
    });
    for (let start = 0; start < checks.length; start += 200) {
      await tx.insert(testChecks).values(
        checks.slice(start, start + 200).map((check, index) => ({ id: randomUUID(), runId: id, position: start + index, ...check })),
      );
    }
    // Keep the newest runs only; their checks go with them.
    const old = await tx.select({ id: testRuns.id }).from(testRuns).orderBy(desc(testRuns.startedAt)).offset(KEEP_RUNS).limit(1000);
    if (old.length) await tx.delete(testRuns).where(inArray(testRuns.id, old.map((row) => row.id)));
  });

  // Show it now, and build the pages again a moment later in case one was being built
  // from the old results at the same time (see SETTLE_MS).
  revalidateTag(TEST_RUNS_TAG, { expire: 0 });
  after(async () => {
    await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
    revalidateTag(TEST_RUNS_TAG, { expire: 0 });
  });
  return answer(201, { id, status: run.status });
}

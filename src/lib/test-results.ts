import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

// A test run as the Playwright reporter sends it (tests/support/results-reporter.ts).
// The site shows only what was stored from a real run: the status is worked out here
// from the counts, and the counts must match the checks sent.

const status = z.enum(["passed", "failed", "flaky", "skipped"]);
const browsers = z.string().trim().min(1).max(120);
const https = z
  .url()
  .max(500)
  .refine((value) => value.startsWith("https://"), "must be an https address");
const count = z.number().int().min(0).max(100_000);

const TestRunInput = z.object({
  environment: z.enum(["local", "ci", "live"]),
  suite: z.enum(["full", "live-check"]),
  browsers,
  startedAt: z.iso.datetime(),
  durationMs: z.number().int().min(0).max(24 * 60 * 60 * 1000),
  passed: count,
  failed: count,
  flaky: count,
  skipped: count,
  commitSha: z
    .string()
    .regex(/^[0-9a-f]{7,40}$/)
    .optional(),
  runUrl: https.optional(),
  reportUrl: https.optional(),
  checks: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(300),
        status,
        browsers,
        durationMs: z.number().int().min(0).max(24 * 60 * 60 * 1000),
      }),
    )
    .min(1)
    .max(2000),
});

export type TestRunInput = z.infer<typeof TestRunInput>;
export type RunStatus = "passed" | "failed" | "flaky";

/** Failed if anything failed; flaky if something only passed on a retry; otherwise passed. */
export function runStatus(counts: { failed: number; flaky: number }): RunStatus {
  if (counts.failed > 0) return "failed";
  if (counts.flaky > 0) return "flaky";
  return "passed";
}

export function parseTestRun(
  body: unknown,
): { ok: true; run: TestRunInput & { status: RunStatus } } | { ok: false; error: string } {
  const parsed = TestRunInput.safeParse(body);
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ") };
  const run = parsed.data;
  for (const key of ["passed", "failed", "flaky", "skipped"] as const) {
    const listed = run.checks.filter((check) => check.status === key).length;
    if (listed !== run[key]) return { ok: false, error: `${key}: the run says ${run[key]} but lists ${listed} checks` };
  }
  return { ok: true, run: { ...run, status: runStatus(run) } };
}

/** Compares an `Authorization: Bearer …` header with the secret, in constant time. */
export function secretMatches(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header?.startsWith("Bearer ")) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(header.slice("Bearer ".length)), digest(secret));
}

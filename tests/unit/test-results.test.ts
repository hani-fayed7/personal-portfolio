import { describe, expect, it } from "vitest";
import { parseTestRun, runStatus, secretMatches } from "@/lib/test-results";

const run = {
  environment: "ci",
  suite: "full",
  browsers: "Chromium, Firefox, WebKit",
  startedAt: "2026-12-24T10:00:00.000Z",
  durationMs: 312000,
  passed: 2,
  failed: 0,
  flaky: 0,
  skipped: 1,
  commitSha: "519ba92",
  runUrl: "https://github.com/hani-fayed7/personal-portfolio/actions/runs/1",
  checks: [
    { title: "the home page shows the name", status: "passed", browsers: "Chromium, Firefox, WebKit", durationMs: 1200 },
    { title: "the contact form sends a message", status: "passed", browsers: "Chromium", durationMs: 3400 },
    { title: "the phone layout", status: "skipped", browsers: "Firefox", durationMs: 0 },
  ],
};

describe("parseTestRun", () => {
  it("accepts a complete run", () => {
    const result = parseTestRun(run);
    expect(result.ok).toBe(true);
  });

  it("works out the status from the counts, whatever the sender says", () => {
    const checks = [{ ...run.checks[0], status: "failed" }, ...run.checks.slice(1)];
    const result = parseTestRun({ ...run, status: "passed", passed: 1, failed: 1, checks });
    expect(result.ok && result.run.status).toBe("failed");
  });

  it("rejects a run whose counts don't match its checks", () => {
    expect(parseTestRun({ ...run, passed: 5 }).ok).toBe(false);
  });

  it("rejects unknown environments, links that aren't https, and missing fields", () => {
    expect(parseTestRun({ ...run, environment: "prod" }).ok).toBe(false);
    expect(parseTestRun({ ...run, runUrl: "javascript:alert(1)" }).ok).toBe(false);
    expect(parseTestRun({ ...run, checks: undefined }).ok).toBe(false);
    expect(parseTestRun(null).ok).toBe(false);
  });

  it("rejects a check title that is too long", () => {
    const checks = [{ ...run.checks[0], title: "x".repeat(301) }, ...run.checks.slice(1)];
    expect(parseTestRun({ ...run, checks }).ok).toBe(false);
  });
});

describe("runStatus", () => {
  it("is failed when anything failed, flaky when something passed on a retry, otherwise passed", () => {
    expect(runStatus({ failed: 1, flaky: 3 })).toBe("failed");
    expect(runStatus({ failed: 0, flaky: 2 })).toBe("flaky");
    expect(runStatus({ failed: 0, flaky: 0 })).toBe("passed");
  });
});

describe("secretMatches", () => {
  it("accepts only the exact secret", () => {
    expect(secretMatches("Bearer s3cret-value", "s3cret-value")).toBe(true);
    expect(secretMatches("Bearer s3cret-valuE", "s3cret-value")).toBe(false);
    expect(secretMatches("s3cret-value", "s3cret-value")).toBe(false);
    expect(secretMatches(null, "s3cret-value")).toBe(false);
  });

  it("never matches when no secret is set", () => {
    expect(secretMatches("Bearer ", "")).toBe(false);
    expect(secretMatches("Bearer anything", undefined)).toBe(false);
  });
});

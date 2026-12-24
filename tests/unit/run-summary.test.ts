import { describe, expect, it } from "vitest";
import { parseTestRun } from "@/lib/test-results";
import { summariseRun, type TestOutcome } from "../support/run-summary";

const outcome = (title: string[], project: string, result: TestOutcome["outcome"], durationMs = 1000): TestOutcome => ({
  titlePath: title,
  project,
  outcome: result,
  durationMs,
});

const meta = { startedAt: new Date("2026-12-24T10:00:00Z"), durationMs: 300000, environment: "ci" as const };

describe("summariseRun", () => {
  it("merges one test run in several browsers into one check, in plain words", () => {
    const run = summariseRun(
      [
        outcome(["Home page", "shows the name and role"], "chromium", "expected"),
        outcome(["Home page", "shows the name and role"], "firefox", "expected"),
        outcome(["Home page", "shows the name and role"], "webkit", "expected", 2500),
      ],
      meta,
    );
    expect(run.checks).toEqual([
      { title: "Home page: shows the name and role", status: "passed", browsers: "Chromium, Firefox, WebKit", durationMs: 2500 },
    ]);
    expect(run).toMatchObject({ passed: 1, failed: 0, flaky: 0, skipped: 0, browsers: "Chromium, Firefox, WebKit" });
  });

  it("calls a check failed if it failed anywhere, and flaky if it only passed on a retry", () => {
    const run = summariseRun(
      [
        outcome(["Contact", "sends a message"], "chromium", "expected"),
        outcome(["Contact", "sends a message"], "webkit", "unexpected"),
        outcome(["Skills", "highlight where used"], "webkit", "flaky"),
        outcome(["Skills", "highlight where used"], "chromium", "expected"),
      ],
      meta,
    );
    expect(run.checks.map((check) => [check.title, check.status])).toEqual([
      ["Contact: sends a message", "failed"],
      ["Skills: highlight where used", "flaky"],
    ]);
    expect(run).toMatchObject({ passed: 0, failed: 1, flaky: 1 });
  });

  it("counts a test skipped everywhere as skipped, and names the dashboard projects' browser", () => {
    const run = summariseRun(
      [
        outcome(["Phone layout", "fits"], "firefox", "skipped"),
        outcome(["Logo", "can be changed"], "admin-edits", "expected"),
        outcome(["Logo", "can be changed"], "chromium", "skipped"),
      ],
      meta,
    );
    expect(run.checks).toEqual([
      { title: "Phone layout: fits", status: "skipped", browsers: "Firefox", durationMs: 1000 },
      { title: "Logo: can be changed", status: "passed", browsers: "Chromium", durationMs: 1000 },
    ]);
  });

  it("builds a run the results endpoint accepts", () => {
    const run = summariseRun([outcome(["A", "b"], "chromium", "expected"), outcome(["C"], "webkit", "unexpected")], {
      ...meta,
      commitSha: "519ba92",
      runUrl: "https://github.com/hani-fayed7/personal-portfolio/actions/runs/1",
    });
    expect(parseTestRun(run)).toMatchObject({ ok: true, run: { status: "failed" } });
  });
});

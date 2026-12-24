import type { TestRun } from "@/content/public";
import { formatDateTime } from "@/lib/format-date";
import { RunReveal } from "./RunReveal";
import { Section } from "./Section";

// The site's own latest test run, exactly as it was stored by the Playwright reporter
// (see src/app/api/test-runs). Failures are shown as failures; nothing here is made up.

type Check = TestRun["checks"][number];

const runResult: Record<TestRun["status"], { text: string; tone: string }> = {
  passed: { text: "Passed", tone: "border-pass/40 text-pass" },
  failed: { text: "Failed", tone: "border-fail/40 text-fail" },
  flaky: { text: "Passed with retries", tone: "border-warn/40 text-warn" },
};
const where: Record<TestRun["environment"], string> = {
  local: "on a local computer",
  ci: "on GitHub Actions",
  live: "against the live site",
};
const mark: Record<Check["status"], { symbol: string; tone: string }> = {
  passed: { symbol: "✓", tone: "text-pass" },
  failed: { symbol: "✗", tone: "text-fail" },
  flaky: { symbol: "↻", tone: "text-warn" },
  skipped: { symbol: "–", tone: "text-muted" },
};
// Failures first, then checks that needed a retry, then the rest in their order.
const order: Record<Check["status"], number> = { failed: 0, flaky: 1, passed: 2, skipped: 2 };
const ALWAYS_SHOWN = 8;

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
/** "Chromium, Firefox, WebKit" → "Chromium, Firefox and WebKit". */
const listed = (browsers: string) => browsers.replace(/, ([^,]+)$/, " and $1");

export function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return ms < 10_000 ? `${(ms / 1000).toFixed(1)} s` : `${seconds} s`;
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

function summary(run: TestRun): string {
  const parts = [`${plural(run.passed, "check")} passed`, run.failed ? `${run.failed} failed` : "none failed"];
  if (run.flaky) parts.push(`${run.flaky} passed only on a retry`);
  if (run.skipped) parts.push(`${run.skipped} skipped`);
  return `${parts.join(", ")}.`;
}

function checkResult(check: Check): string {
  if (check.status === "failed") return `Failed in ${listed(check.browsers)}`;
  if (check.status === "flaky") return `Passed on a retry in ${listed(check.browsers)}`;
  if (check.status === "skipped") return "Skipped";
  return "Passed";
}

function CheckRow({ check, index }: { check: Check; index?: number }) {
  return (
    <li
      data-check-status={check.status}
      style={index === undefined ? undefined : ({ "--i": index } as React.CSSProperties)}
      className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3 border-b border-grid py-3 sm:grid-cols-[1.5rem_minmax(0,1fr)_auto]">
      <span aria-hidden="true" data-check-mark={index === undefined ? undefined : ""} className={`run-mark font-mono font-bold ${mark[check.status].tone}`}>
        {mark[check.status].symbol}
      </span>
      <span>{check.title}</span>
      <span className={`col-start-2 font-mono text-xs sm:col-start-3 sm:text-right ${check.status === "passed" ? "text-ink-2" : mark[check.status].tone}`}>
        {checkResult(check)}
        {check.status === "passed" ? <span className="text-muted"> in {listed(check.browsers)}</span> : null}
      </span>
    </li>
  );
}

export function TestsSection({ run }: { run: TestRun | null }) {
  const checks = run ? [...run.checks].sort((a, b) => order[a.status] - order[b.status] || a.position - b.position) : [];
  const shown = Math.max(ALWAYS_SHOWN, checks.filter((check) => check.status === "failed" || check.status === "flaky").length);
  const github = run?.runUrl?.startsWith("https://github.com/") ? run.runUrl : null;

  return (
    <Section
      id="tests"
      title="Tests on this website"
      intro="This site is checked by its own Playwright test suite in Chromium, Firefox and WebKit. Below is the latest run that was sent here, whatever its result."
    >
      {run ? (
        <RunReveal>
          <div className="grid gap-10 md:grid-cols-12" style={{ "--n": Math.min(shown, checks.length) } as React.CSSProperties}>
            <div className="md:col-span-4">
              <p
                data-testid="run-result"
                className={`run-result inline-block rounded border px-3 py-1 font-mono text-lg font-bold ${runResult[run.status].tone}`}
              >
                {runResult[run.status].text}
              </p>
              <p className="mt-4 text-lg">{summary(run)}</p>
              <p className="mt-3 text-ink-2">
                Ran on {formatDateTime(run.startedAt)}, {where[run.environment]}, in {listed(run.browsers)}. It took{" "}
                {formatDuration(run.durationMs)}.
              </p>
              {run.commitSha ? <p className="mt-3 font-mono text-sm text-muted">Code version {run.commitSha.slice(0, 7)}</p> : null}
              {github ? (
                <a href={github} className="mt-5 inline-block text-accent underline underline-offset-4">
                  See this run on GitHub
                </a>
              ) : null}
            </div>
            <div className="min-w-0 md:col-span-7 md:col-start-6">
              <ul aria-label="Checks in this run">
                {checks.slice(0, shown).map((check, index) => (
                  <CheckRow key={check.id} check={check} index={index} />
                ))}
              </ul>
              {checks.length > shown ? (
                <details className="mt-4">
                  <summary className="cursor-pointer text-accent underline-offset-4 hover:underline">Show all {checks.length} checks</summary>
                  <ul aria-label="More checks in this run">
                    {checks.slice(shown).map((check) => (
                      <CheckRow key={check.id} check={check} />
                    ))}
                  </ul>
                </details>
              ) : null}
            </div>
          </div>
        </RunReveal>
      ) : (
        <p className="text-lg text-ink-2">No test results have been published yet.</p>
      )}
    </Section>
  );
}

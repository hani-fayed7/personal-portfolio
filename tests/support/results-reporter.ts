import type { FullConfig, FullResult, Reporter, Suite, TestCase } from "@playwright/test/reporter";
import { summariseRun, type TestOutcome } from "./run-summary";

/**
 * Sends each run's results to the site (POST /api/test-runs), which shows the latest one in
 * its Tests section. It sends only when TEST_RESULTS_URL and TEST_RESULTS_SECRET are set, and
 * a failure to send never changes the run's own result: it is reported in the output instead.
 *
 * TEST_RESULTS_ENVIRONMENT may say "local", "ci" or "live"; otherwise it is "ci" on CI and
 * "local" elsewhere. On GitHub Actions the run links to its page there.
 */
export default class ResultsReporter implements Reporter {
  private startedAt = new Date();
  private suite: Suite | undefined;

  onBegin(_config: FullConfig, suite: Suite) {
    this.startedAt = new Date();
    this.suite = suite;
  }

  async onEnd(result: FullResult) {
    const url = process.env.TEST_RESULTS_URL;
    const secret = process.env.TEST_RESULTS_SECRET;
    if (!url || !secret || !this.suite) return;

    const outcomes: TestOutcome[] = this.suite.allTests().map((test: TestCase) => ({
      titlePath: test.titlePath().slice(3),
      project: test.parent.project()?.name ?? "",
      outcome: test.outcome(),
      durationMs: test.results.at(-1)?.duration ?? 0,
    }));
    if (outcomes.length === 0) return;

    const environment = (["local", "ci", "live"] as const).find((name) => name === process.env.TEST_RESULTS_ENVIRONMENT) ?? (process.env.CI ? "ci" : "local");
    const { GITHUB_SERVER_URL: server, GITHUB_REPOSITORY: repository, GITHUB_RUN_ID: runId, GITHUB_SHA: sha } = process.env;
    const body = summariseRun(outcomes, {
      startedAt: this.startedAt,
      durationMs: result.duration,
      environment,
      commitSha: sha,
      runUrl: server && repository && runId ? `${server}/${repository}/actions/runs/${runId}` : undefined,
    });

    try {
      const response = await fetch(new URL("/api/test-runs", url), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
      });
      const text = await response.text();
      if (response.ok) console.log(`Test results sent to ${new URL(url).host}: ${body.passed} passed, ${body.failed} failed, ${body.flaky} flaky, ${body.skipped} skipped.`);
      else console.log(`Test results were not stored (${response.status}): ${text.slice(0, 300)}`);
    } catch (error) {
      console.log(`Test results could not be sent: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  printsToStdio() {
    return false;
  }
}

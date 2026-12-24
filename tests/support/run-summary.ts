// Turns Playwright's per-browser results into one run for the site: one check per test,
// named in plain words, with the browsers it ran in. Used by results-reporter.ts.

export type TestOutcome = {
  /** Describe titles, then the test title (no project or file). */
  titlePath: string[];
  project: string;
  outcome: "expected" | "unexpected" | "flaky" | "skipped";
  durationMs: number;
};

type CheckStatus = "passed" | "failed" | "flaky" | "skipped";

export type RunMeta = {
  startedAt: Date;
  durationMs: number;
  environment: "local" | "ci" | "live";
  commitSha?: string;
  runUrl?: string;
};

/** The browser each Playwright project runs in (the dashboard projects use Chromium). */
const browserOf: Record<string, string> = {
  chromium: "Chromium",
  firefox: "Firefox",
  webkit: "WebKit",
  "admin-edits": "Chromium",
  "password-reset": "Chromium",
};
const browserOrder = ["Chromium", "Firefox", "WebKit"];

const statusOf: Record<TestOutcome["outcome"], CheckStatus> = {
  expected: "passed",
  unexpected: "failed",
  flaky: "flaky",
  skipped: "skipped",
};
// When one test ends differently in different browsers, the worst result counts.
const rank: Record<CheckStatus, number> = { skipped: 0, passed: 1, flaky: 2, failed: 3 };

export function summariseRun(outcomes: TestOutcome[], meta: RunMeta) {
  const checks = new Map<string, { status: CheckStatus; ran: Set<string>; skippedIn: Set<string>; durationMs: number }>();
  for (const item of outcomes) {
    const title = item.titlePath.filter(Boolean).reduce((text, part, index, all) => (index === all.length - 1 && index > 0 ? `${text}: ${part}` : text ? `${text}, ${part}` : part), "");
    const browser = browserOf[item.project] ?? item.project;
    const status = statusOf[item.outcome];
    const check = checks.get(title) ?? { status: "skipped" as CheckStatus, ran: new Set<string>(), skippedIn: new Set<string>(), durationMs: 0 };
    if (status === "skipped") check.skippedIn.add(browser);
    else check.ran.add(browser);
    if (rank[status] > rank[check.status]) check.status = status;
    check.durationMs = Math.max(check.durationMs, Math.round(item.durationMs));
    checks.set(title, check);
  }

  const list = [...checks].map(([title, check]) => {
    const browsers = check.ran.size ? check.ran : check.skippedIn;
    return {
      title: title.length > 300 ? `${title.slice(0, 299)}…` : title,
      status: check.status,
      browsers: browserOrder.filter((name) => browsers.has(name)).join(", "),
      durationMs: check.durationMs,
    };
  });
  const count = (status: CheckStatus) => list.filter((check) => check.status === status).length;
  const used = new Set(list.filter((check) => check.status !== "skipped").flatMap((check) => check.browsers.split(", ")));

  return {
    environment: meta.environment,
    suite: "full" as const,
    browsers: browserOrder.filter((name) => used.has(name)).join(", ") || "None",
    startedAt: meta.startedAt.toISOString(),
    durationMs: Math.round(meta.durationMs),
    passed: count("passed"),
    failed: count("failed"),
    flaky: count("flaky"),
    skipped: count("skipped"),
    ...(meta.commitSha ? { commitSha: meta.commitSha } : {}),
    ...(meta.runUrl ? { runUrl: meta.runUrl } : {}),
    checks: list,
  };
}

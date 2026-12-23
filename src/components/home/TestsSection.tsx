import type { TestRun } from "@/content/public";
import { Section } from "./Section";

const statusText: Record<TestRun["status"], string> = {
  passed: "Passed",
  failed: "Failed",
  flaky: "Passed with retries",
};

export function TestsSection({ run }: { run: TestRun | null }) {
  return (
    <Section
      id="tests"
      title="Tests on this website"
      intro="This site is checked by a Playwright test suite on Chromium, Firefox and WebKit. The result of the latest run is shown here, whatever it was."
    >
      {run ? (
        <p className="text-lg">
          Latest run: <strong>{statusText[run.status]}</strong>. {run.passed} passed, {run.failed} failed,{" "}
          {run.skipped} skipped.
        </p>
      ) : (
        <p className="text-lg text-ink-2">No test results have been published yet.</p>
      )}
    </Section>
  );
}

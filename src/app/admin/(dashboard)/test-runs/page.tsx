import type { Metadata } from "next";
import { listTestRuns } from "@/admin/queries";
import { deleteTestRun } from "@/admin/test-run-actions";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { requireAdmin } from "@/lib/admin-guard";
import { formatDateTime } from "@/lib/format-date";

// Every dashboard page waits for the login check, so navigations here can't be instant (on purpose).
export const instant = false;

export const metadata: Metadata = { title: "Test runs" };

const statusText = { passed: "Passed", failed: "Failed", flaky: "Passed with retries" } as const;
const statusClass = { passed: "text-pass", failed: "text-fail", flaky: "text-warn" } as const;

export default async function TestRunsPage() {
  await requireAdmin();
  const runs = await listTestRuns(20);
  return (
    <>
      <h1 className="text-3xl font-bold">Test runs</h1>
      <p className="mt-2 text-ink-2">The latest 20 runs sent by GitHub Actions or a local run. The newest is shown on the site.</p>
      {runs.length === 0 ? (
        <p className="mt-8 text-ink-2">No test runs yet.</p>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-ink/30">
              <tr>
                <th scope="col" className="py-2 pr-4 font-medium">Result</th>
                <th scope="col" className="py-2 pr-4 font-medium">Where</th>
                <th scope="col" className="py-2 pr-4 font-medium">Started</th>
                <th scope="col" className="py-2 pr-4 font-medium">Passed / failed / skipped</th>
                <th scope="col" className="py-2 pr-4 font-medium">Time</th>
                <th scope="col" className="py-2 pr-4 font-medium">Run</th>
                <th scope="col" className="py-2 font-medium">
                  <span className="sr-only">Delete</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-grid">
              {runs.map((run) => (
                <tr key={run.id}>
                  <td className={`py-2 pr-4 font-medium ${statusClass[run.status]}`}>{statusText[run.status]}</td>
                  <td className="py-2 pr-4">
                    {run.environment}, {run.suite === "full" ? "full suite" : "live check"}
                  </td>
                  <td className="py-2 pr-4 font-mono text-xs">{formatDateTime(run.startedAt)}</td>
                  <td className="py-2 pr-4 font-mono">
                    {run.passed} / {run.failed} / {run.skipped}
                  </td>
                  <td className="py-2 pr-4 font-mono">{Math.round(run.durationMs / 1000)} s</td>
                  <td className="py-2 pr-4">
                    {run.runUrl ? (
                      <a href={run.runUrl} className="text-accent underline underline-offset-4">
                        Open
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-2">
                    <ConfirmDelete
                      action={deleteTestRun.bind(null, run.id)}
                      what={`the run from ${formatDateTime(run.startedAt)}`}
                      note="The site then shows the run before it. This can't be undone."
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

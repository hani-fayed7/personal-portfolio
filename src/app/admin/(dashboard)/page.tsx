import type { Metadata } from "next";
import Link from "next/link";
import { listItems, listTestRuns, unreadMessageCount } from "@/admin/queries";
import { contentTypes, type ContentType } from "@/admin/registry";
import { requireAdmin } from "@/lib/admin-guard";

// Every dashboard page waits for the login check, so navigations here can't be instant (on purpose).
export const instant = false;

export const metadata: Metadata = { title: "Admin dashboard" };

export default async function OverviewPage() {
  const { user } = await requireAdmin();
  const types = Object.keys(contentTypes) as ContentType[];
  const [unread, runs, ...lists] = await Promise.all([
    unreadMessageCount(),
    listTestRuns(1),
    ...types.map((type) => listItems(type)),
  ]);
  const run = runs[0];

  return (
    <>
      <h1 className="text-3xl font-bold">Overview</h1>
      <p className="mt-2 text-ink-2">Signed in as {user.email}</p>

      <section aria-labelledby="messages-title" className="mt-10">
        <h2 id="messages-title" className="text-xl font-bold">
          Messages
        </h2>
        <p className="mt-2">
          <Link href="/admin/messages" className="text-accent underline underline-offset-4">
            {unread === 0 ? "No unread messages" : `${unread} unread ${unread === 1 ? "message" : "messages"}`}
          </Link>
        </p>
      </section>

      <section aria-labelledby="content-title" className="mt-10">
        <h2 id="content-title" className="text-xl font-bold">
          Content
        </h2>
        <ul className="mt-3 divide-y divide-grid border-y border-grid">
          {types.map((type, index) => {
            const items = lists[index];
            const waiting = items.filter((item) => item.status !== "Published").length;
            return (
              <li key={type} className="flex min-h-12 flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/admin/${type}`} className="underline-offset-4 hover:underline">
                  {contentTypes[type].label}
                </Link>
                <span className="text-sm text-muted">
                  {items.length} {items.length === 1 ? "item" : "items"}
                  {waiting ? `, ${waiting} not published` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="runs-title" className="mt-10">
        <h2 id="runs-title" className="text-xl font-bold">
          Latest test run
        </h2>
        {run ? (
          <p className="mt-2">
            {run.status === "passed" ? "Passed" : run.status === "failed" ? "Failed" : "Passed with retries"} on{" "}
            {run.environment}, {run.startedAt.toISOString().slice(0, 16).replace("T", " ")} UTC.{" "}
            <Link href="/admin/test-runs" className="text-accent underline underline-offset-4">
              All runs
            </Link>
          </p>
        ) : (
          <p className="mt-2 text-ink-2">No test runs yet.</p>
        )}
      </section>
    </>
  );
}

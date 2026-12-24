import type { Metadata } from "next";
import Link from "next/link";
import { listMessages } from "@/admin/queries";
import { Notice } from "@/components/admin/Notice";
import { requireAdmin } from "@/lib/admin-guard";
import { formatDateTime } from "@/lib/format-date";

// Every dashboard page waits for the login check, so navigations here can't be instant (on purpose).
export const instant = false;

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  await requireAdmin();
  const messages = await listMessages();
  return (
    <>
      <h1 className="text-3xl font-bold">Messages</h1>
      <Notice searchParams={searchParams} />
      {messages.length === 0 ? (
        <p className="mt-8 text-ink-2">No messages yet. Messages sent through the contact form appear here.</p>
      ) : (
        <ul className="mt-8 divide-y divide-grid border-y border-grid">
          {messages.map((message) => (
            <li key={message.id} className="py-3">
              <Link href={`/admin/messages/${message.id}`} className="block rounded hover:bg-grid/60">
                <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className={message.readAt ? "" : "font-bold"}>
                    {message.name}
                    {message.readAt ? null : (
                      <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-xs font-normal text-paper">Unread</span>
                    )}
                  </span>
                  <span className="font-mono text-xs text-muted">{formatDateTime(message.createdAt)}</span>
                </span>
                <span className="mt-1 block truncate text-sm text-ink-2">{message.message}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

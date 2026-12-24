import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteMessage, setMessageRead } from "@/admin/message-actions";
import { getMessage } from "@/admin/queries";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { requireAdmin } from "@/lib/admin-guard";
import { formatDateTime } from "@/lib/format-date";
import { button, textLink } from "@/components/ui/styles";

// Every dashboard page waits for the login check, so navigations here can't be instant (on purpose).
export const instant = false;

export const metadata: Metadata = { title: "Message" };

export default async function MessagePage({ params }: PageProps<"/admin/messages/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const message = await getMessage(id);
  if (!message) notFound();
  const read = Boolean(message.readAt);

  return (
    <>
      <Link href="/admin/messages" className={`text-sm text-ink-2 underline ${textLink}`}>
        Messages
      </Link>
      <h1 className="mt-3 text-3xl font-bold">Message from {message.name}</h1>
      <p className="mt-2 text-ink-2">
        {message.email}, {formatDateTime(message.createdAt)}
      </p>
      <p data-testid="message-body" className="mt-6 max-w-2xl whitespace-pre-wrap rounded border border-grid p-4 text-lg">
        {message.message}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={`mailto:${message.email}?subject=${encodeURIComponent("Re: your message")}`}
          className={button.primary}
        >
          Reply by email
        </a>
        <form action={setMessageRead.bind(null, id, !read)}>
          <button type="submit" className={button.secondary}>
            {read ? "Mark as unread" : "Mark as read"}
          </button>
        </form>
        <ConfirmDelete action={deleteMessage.bind(null, id)} what={`the message from ${message.name}`} />
      </div>
    </>
  );
}

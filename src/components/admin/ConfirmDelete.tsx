"use client";

import { useRef } from "react";

/** A Delete button that asks first, in an in-page dialog. */
export function ConfirmDelete({
  action,
  what,
  verb = "Delete",
  note = "This can't be undone.",
  label,
}: {
  action: () => Promise<void>;
  what: string;
  verb?: string;
  note?: string;
  /** The button's text, if not just the verb ("Remove CV"). */
  label?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex min-h-11 items-center rounded border border-fail/60 px-4 text-sm text-fail"
      >
        {label ?? verb}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="confirm-delete-title"
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded border border-ink/20 bg-paper p-6 text-ink backdrop:bg-ink/40"
      >
        <h2 id="confirm-delete-title" className="text-xl font-bold">
          {verb} {what}?
        </h2>
        <p className="mt-2 text-ink-2">{note}</p>
        <form action={action} className="mt-6 flex flex-wrap gap-3">
          <button type="submit" className="inline-flex min-h-11 items-center rounded bg-fail px-4 text-sm text-paper">
            Yes, {verb.toLowerCase()}
          </button>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="inline-flex min-h-11 items-center rounded border border-ink/25 px-4 text-sm"
            autoFocus
          >
            Cancel
          </button>
        </form>
      </dialog>
    </>
  );
}

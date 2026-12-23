"use client";

import { useRef } from "react";

/** A Delete button that asks first, in an in-page dialog. */
export function ConfirmDelete({ action, what }: { action: () => Promise<void>; what: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex min-h-11 items-center rounded border border-fail/60 px-4 text-sm text-fail"
      >
        Delete
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="confirm-delete-title"
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded border border-ink/20 bg-paper p-6 text-ink backdrop:bg-ink/40"
      >
        <h2 id="confirm-delete-title" className="text-xl font-bold">
          Delete {what}?
        </h2>
        <p className="mt-2 text-ink-2">This can&apos;t be undone.</p>
        <form action={action} className="mt-6 flex flex-wrap gap-3">
          <button type="submit" className="inline-flex min-h-11 items-center rounded bg-fail px-4 text-sm text-paper">
            Yes, delete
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

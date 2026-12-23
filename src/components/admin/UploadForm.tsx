"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { UploadState } from "@/admin/file-actions";

type Props = {
  action: (state: UploadState, form: FormData) => Promise<UploadState>;
  fileName: string;
  fileLabel: string;
  accept: string;
  button: string;
  /** Adds a required description field (for images). */
  altLabel?: string;
  defaultAlt?: string;
};

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center rounded bg-ink px-5 text-sm font-medium text-paper disabled:opacity-60">
      {pending ? "Uploading…" : label}
    </button>
  );
}

export function UploadForm({ action, fileName, fileLabel, accept, button, altLabel, defaultAlt }: Props) {
  const [state, formAction] = useActionState(action, { status: "idle" });
  const id = `upload-${fileName}`;
  return (
    <form action={formAction} className="mt-4 space-y-4">
      {state.status === "done" ? (
        <p role="status" className="rounded border border-accent/40 px-4 py-2 text-sm">
          {state.message}
        </p>
      ) : null}
      {state.status === "error" ? (
        <p role="alert" className="rounded border border-fail/50 px-4 py-2 text-sm text-fail">
          {state.message}
        </p>
      ) : null}
      <div>
        <label htmlFor={id} className="font-medium">
          {fileLabel}
        </label>
        <input id={id} name={fileName} type="file" accept={accept} className="mt-1.5 block w-full text-sm file:mr-3 file:min-h-11 file:rounded file:border file:border-ink/25 file:bg-paper file:px-4" />
      </div>
      {altLabel ? (
        <div>
          <label htmlFor={`${id}-alt`} className="font-medium">
            {altLabel}
          </label>
          <input id={`${id}-alt`} name="alt" defaultValue={defaultAlt} className="mt-1.5 block w-full rounded border border-muted/60 bg-paper px-3 py-2.5" />
        </div>
      ) : null}
      <Submit label={button} />
    </form>
  );
}

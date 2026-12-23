"use client";

import { useActionState, useId, useRef, useState, type DragEvent } from "react";
import { useFormStatus } from "react-dom";
import type { UploadState } from "@/admin/file-actions";
import { button, field, message } from "@/components/ui/styles";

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
    <button type="submit" disabled={pending} className={button.primary}>
      {pending ? "Uploading…" : label}
    </button>
  );
}

export function UploadForm({ action, fileName, fileLabel, accept, button: buttonLabel, altLabel, defaultAlt }: Props) {
  const [state, formAction] = useActionState(action, { status: "idle" });
  const [chosen, setChosen] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    const files = event.dataTransfer.files;
    if (input.current && files.length) {
      input.current.files = files;
      setChosen(files[0].name);
    }
  }

  return (
    <form action={formAction} className="mt-4 space-y-4" onSubmit={() => setChosen(null)}>
      {state.status === "done" ? (
        <p role="status" className={message.success}>
          {state.message}
        </p>
      ) : null}
      {state.status === "error" ? (
        <p role="alert" className={message.error}>
          {state.message}
        </p>
      ) : null}
      <div>
        <span id={`${id}-label`} className={field.label}>
          {fileLabel}
        </span>
        <label
          htmlFor={`${id}-file`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`mt-2 flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-6 text-center text-sm transition-colors ${
            dragging ? "border-accent bg-accent/5" : "border-ink/20 hover:border-accent hover:bg-grid/50"
          }`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="text-muted">
            <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
          </svg>
          {chosen ? (
            <span className="font-medium text-ink">{chosen}</span>
          ) : (
            <span className="text-ink-2">
              Drop a file here, or <span className="font-medium text-accent underline underline-offset-4">choose one</span>
            </span>
          )}
        </label>
        <input
          ref={input}
          id={`${id}-file`}
          name={fileName}
          type="file"
          accept={accept}
          aria-labelledby={`${id}-label`}
          onChange={(event) => setChosen(event.currentTarget.files?.[0]?.name ?? null)}
          className="sr-only"
        />
      </div>
      {altLabel ? (
        <div>
          <label htmlFor={`${id}-alt`} className={field.label}>
            {altLabel}
          </label>
          <input id={`${id}-alt`} name="alt" defaultValue={defaultAlt} className={`mt-2 ${field.input}`} />
        </div>
      ) : null}
      <Submit label={buttonLabel} />
    </form>
  );
}

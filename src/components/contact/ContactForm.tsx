"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { button, field, message as messageStyle } from "@/components/ui/styles";
import { contactErrors, type ContactErrors, type ContactField, type ContactState } from "@/content/contact";

type Action = (state: ContactState, formData: FormData) => Promise<ContactState>;

const MAX_MESSAGE = 5000;

function SendButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${button.primary} ${button.large} w-full sm:w-auto`}>
      {pending ? (
        <>
          <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-paper border-t-transparent" />
          Sending…
        </>
      ) : (
        "Send message"
      )}
    </button>
  );
}

function ErrorIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mt-0.5 shrink-0">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5v.5" />
    </svg>
  );
}

export function ContactForm({ action, email }: { action: Action; email: string }) {
  const [state, formAction] = useActionState(action, { status: "idle" });
  const [clientErrors, setClientErrors] = useState<ContactErrors | null>(null);
  const [length, setLength] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const messageBox = useRef<HTMLTextAreaElement>(null);

  // Text typed before the page became interactive still counts.
  useEffect(() => {
    if (messageBox.current) setLength(messageBox.current.value.length);
  }, []);

  if (state.status === "sent") {
    return (
      <div role="status" className="flex items-start gap-4 rounded-2xl border border-accent/30 bg-accent/5 p-6 md:p-8">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true" className="draw-check mt-0.5 shrink-0 text-accent">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
        <p className="text-xl">Message sent. Thanks, I&apos;ll reply by email.</p>
      </div>
    );
  }

  const errors: ContactErrors = clientErrors ?? (state.status === "invalid" ? state.errors : {});
  const values = "values" in state ? state.values : { name: "", email: "", message: "" };

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const found = contactErrors(data);
    if (Object.keys(found).length) {
      event.preventDefault();
      setClientErrors(found);
      const first = (["name", "email", "message"] as ContactField[]).find((name) => found[name]);
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setClientErrors(null);
  }

  const describe = (name: ContactField) =>
    errors[name] ? { "aria-invalid": true as const, "aria-describedby": `contact-${name}-error` } : {};
  const fieldError = (name: ContactField) =>
    errors[name] ? (
      <p id={`contact-${name}-error`} className={field.error}>
        <ErrorIcon />
        {errors[name]}
      </p>
    ) : null;

  return (
    <form
      ref={form}
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      className="space-y-6 rounded-2xl border border-ink/10 bg-grid/30 p-5 sm:p-8"
    >
      {state.status === "limited" ? (
        <p role="alert" className={messageStyle.error}>
          You&apos;ve sent several messages already. Try again later, or email {email}.
        </p>
      ) : null}
      {state.status === "failed" ? (
        <p role="alert" className={messageStyle.error}>
          The message couldn&apos;t be sent. Try again, or email {email}.
        </p>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className={field.label}>
            Name
          </label>
          <input id="contact-name" name="name" autoComplete="name" defaultValue={values.name} className={`mt-2 ${field.input}`} {...describe("name")} />
          {fieldError("name")}
        </div>
        <div>
          <label htmlFor="contact-email" className={field.label}>
            Email
          </label>
          <input id="contact-email" name="email" type="email" autoComplete="email" defaultValue={values.email} className={`mt-2 ${field.input}`} {...describe("email")} />
          {fieldError("email")}
        </div>
      </div>
      <div>
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor="contact-message" className={field.label}>
            Message
          </label>
          <span className="font-mono text-xs text-muted" aria-hidden="true">
            {length} / {MAX_MESSAGE}
          </span>
        </div>
        <textarea
          ref={messageBox}
          id="contact-message"
          name="message"
          rows={7}
          maxLength={MAX_MESSAGE}
          defaultValue={values.message}
          onChange={(event) => setLength(event.currentTarget.value.length)}
          className={`mt-2 resize-y ${field.input}`}
          {...describe("message")}
        />
        {fieldError("message")}
      </div>
      {/* Hidden from people and screen readers; bots tend to fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="contact-website">Leave this field empty</label>
        <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <SendButton />
    </form>
  );
}

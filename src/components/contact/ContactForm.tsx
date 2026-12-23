"use client";

import { useActionState, useRef, useState, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { contactErrors, type ContactErrors, type ContactField, type ContactState } from "@/content/contact";

type Action = (state: ContactState, formData: FormData) => Promise<ContactState>;

const fieldClass =
  "mt-2 block w-full rounded border border-muted/60 bg-paper px-4 py-3 text-lg text-ink aria-[invalid=true]:border-fail";

function SendButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex min-h-13 items-center gap-3 rounded bg-ink px-7 text-base font-medium text-paper hover:bg-accent disabled:opacity-70"
    >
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

export function ContactForm({ action, email }: { action: Action; email: string }) {
  const [state, formAction] = useActionState(action, { status: "idle" });
  const [clientErrors, setClientErrors] = useState<ContactErrors | null>(null);
  const form = useRef<HTMLFormElement>(null);

  if (state.status === "sent") {
    return (
      <div role="status" className="flex items-start gap-4 border-y-2 border-ink py-8">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true" className="mt-0.5 shrink-0 text-accent">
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
      const first = (["name", "email", "message"] as ContactField[]).find((field) => found[field]);
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setClientErrors(null);
  }

  const describe = (field: ContactField) =>
    errors[field] ? { "aria-invalid": true as const, "aria-describedby": `contact-${field}-error` } : {};

  return (
    <form ref={form} action={formAction} onSubmit={onSubmit} noValidate className="space-y-7">
      {state.status === "limited" ? (
        <p role="alert" className="rounded border border-fail/50 px-4 py-3 text-fail">
          You&apos;ve sent several messages already. Try again later, or email {email}.
        </p>
      ) : null}
      {state.status === "failed" ? (
        <p role="alert" className="rounded border border-fail/50 px-4 py-3 text-fail">
          The message couldn&apos;t be sent. Try again, or email {email}.
        </p>
      ) : null}

      <div>
        <label htmlFor="contact-name" className="font-medium">
          Name
        </label>
        <input id="contact-name" name="name" autoComplete="name" defaultValue={values.name} className={fieldClass} {...describe("name")} />
        {errors.name ? <p id="contact-name-error" className="mt-2 text-fail">{errors.name}</p> : null}
      </div>
      <div>
        <label htmlFor="contact-email" className="font-medium">
          Email
        </label>
        <input id="contact-email" name="email" type="email" autoComplete="email" defaultValue={values.email} className={fieldClass} {...describe("email")} />
        {errors.email ? <p id="contact-email-error" className="mt-2 text-fail">{errors.email}</p> : null}
      </div>
      <div>
        <label htmlFor="contact-message" className="font-medium">
          Message
        </label>
        <textarea id="contact-message" name="message" rows={7} defaultValue={values.message} className={fieldClass} {...describe("message")} />
        {errors.message ? <p id="contact-message-error" className="mt-2 text-fail">{errors.message}</p> : null}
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

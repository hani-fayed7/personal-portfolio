"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { useHydrated } from "./useHydrated";
import { button, errorText, field, label, noteText } from "./form-styles";

export function ForgotPasswordForm() {
  const hydrated = useHydrated();
  const [state, setState] = useState<"idle" | "pending" | "sent" | "limited">("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    setState("pending");
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/admin/reset-password",
    });
    // Same message whether or not the email exists, so it can't be used to guess accounts.
    setState(error?.status === 429 ? "limited" : "sent");
  }

  return (
    <form method="post" onSubmit={onSubmit} className="mt-8 space-y-5">
      {state === "sent" ? (
        <p role="status" className={noteText}>
          If that email belongs to the admin account, a reset link is on its way. It works for one hour.
        </p>
      ) : null}
      {state === "limited" ? (
        <p role="alert" className={errorText}>
          Too many requests. Try again in a few minutes.
        </p>
      ) : null}
      <div>
        <label htmlFor="forgot-email" className={label}>
          Email
        </label>
        <input id="forgot-email" name="email" type="email" autoComplete="username" required className={field} />
      </div>
      <button type="submit" className={`${button} w-full`} disabled={!hydrated || state === "pending"}>
        {state === "pending" ? "Sending…" : "Send reset link"}
      </button>
      <p className="text-sm">
        <Link href="/admin/login" className="text-accent underline underline-offset-4">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

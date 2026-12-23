"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { useHydrated } from "./useHydrated";
import { button, errorText, field, label } from "./form-styles";

export function ResetPasswordForm({ token }: { token: string | null }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!token) {
    return (
      <p role="alert" className={`mt-8 ${errorText}`}>
        This reset link is incomplete.{" "}
        <Link href="/admin/forgot-password" className="underline underline-offset-4">
          Ask for a new one
        </Link>
        .
      </p>
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("password"));
    if (newPassword.length < 12) return setError("Use at least 12 characters.");
    if (newPassword !== String(form.get("repeat"))) return setError("The two passwords don't match.");
    setPending(true);
    setError(null);
    const { error: resetError } = await authClient.resetPassword({ newPassword, token: token! });
    if (resetError) {
      setPending(false);
      return setError("This reset link has expired or was already used. Ask for a new one.");
    }
    router.replace("/admin/login?notice=password-reset");
  }

  return (
    <form method="post" onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
      {error ? (
        <p role="alert" className={errorText}>
          {error}
        </p>
      ) : null}
      <div>
        <label htmlFor="reset-password" className={label}>
          New password
        </label>
        <input id="reset-password" name="password" type="password" autoComplete="new-password" minLength={12} required className={field} />
        <p className="mt-1 text-sm text-muted">At least 12 characters.</p>
      </div>
      <div>
        <label htmlFor="reset-repeat" className={label}>
          Repeat the new password
        </label>
        <input id="reset-repeat" name="repeat" type="password" autoComplete="new-password" required className={field} />
      </div>
      <button type="submit" className={`${button} w-full`} disabled={!hydrated || pending}>
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}

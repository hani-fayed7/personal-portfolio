"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { useHydrated } from "./useHydrated";
import { button, errorText, field, label } from "./form-styles";

export function LoginForm() {
  const hydrated = useHydrated();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error: signInError } = await authClient.signIn.email({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    if (signInError) {
      setPending(false);
      setError(
        signInError.status === 429
          ? "Too many attempts. Try again in a minute."
          : "Email or password is incorrect.",
      );
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form method="post" onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
      {error ? (
        <p role="alert" className={errorText}>
          {error}
        </p>
      ) : null}
      <div>
        <label htmlFor="login-email" className={label}>
          Email
        </label>
        <input id="login-email" name="email" type="email" autoComplete="username" required className={field} />
      </div>
      <div>
        <label htmlFor="login-password" className={label}>
          Password
        </label>
        <input id="login-password" name="password" type="password" autoComplete="current-password" required className={field} />
      </div>
      <button type="submit" className={`${button} w-full`} disabled={!hydrated || pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-sm">
        <Link href="/admin/forgot-password" className="text-accent underline underline-offset-4">
          Forgot your password?
        </Link>
      </p>
    </form>
  );
}

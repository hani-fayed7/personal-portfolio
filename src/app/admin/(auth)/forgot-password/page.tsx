import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/admin/ForgotPasswordForm";

export const metadata: Metadata = { title: "Reset your password · Admin" };

export default function ForgotPasswordPage() {
  return (
    <>
      <p className="font-mono text-xs uppercase tracking-wider text-muted">Admin</p>
      <h1 className="mt-2 text-3xl font-bold">Reset your password</h1>
      <p className="mt-3 text-ink-2">Enter the admin email and we&apos;ll send a link to choose a new password.</p>
      <ForgotPasswordForm />
    </>
  );
}

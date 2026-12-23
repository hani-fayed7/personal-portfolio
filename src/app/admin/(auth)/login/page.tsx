import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Sign in · Admin" };

const notices: Record<string, string> = {
  "password-reset": "Your password was changed. Sign in with the new one.",
};

// Rendered separately from the form, so the form never re-mounts while someone is typing.
async function Notice({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const { notice } = await searchParams;
  const text = typeof notice === "string" ? notices[notice] : undefined;
  return text ? (
    <p role="status" className="mt-6 text-sm text-ink-2">
      {text}
    </p>
  ) : null;
}

export default function LoginPage(props: PageProps<"/admin/login">) {
  return (
    <>
      <p className="font-mono text-xs uppercase tracking-wider text-muted">Admin</p>
      <h1 className="mt-2 text-3xl font-bold">Sign in</h1>
      <Suspense fallback={null}>
        <Notice searchParams={props.searchParams} />
      </Suspense>
      <LoginForm />
    </>
  );
}

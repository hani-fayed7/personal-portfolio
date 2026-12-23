import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/admin/ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password · Admin" };

async function Form({ searchParams }: { searchParams: PageProps<"/admin/reset-password">["searchParams"] }) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={typeof token === "string" ? token : null} />;
}

export default function ResetPasswordPage(props: PageProps<"/admin/reset-password">) {
  return (
    <>
      <p className="font-mono text-xs uppercase tracking-wider text-muted">Admin</p>
      <h1 className="mt-2 text-3xl font-bold">Choose a new password</h1>
      <Suspense fallback={null}>
        <Form searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

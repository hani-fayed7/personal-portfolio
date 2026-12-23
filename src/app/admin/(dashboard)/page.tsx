import type { Metadata } from "next";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { requireAdmin } from "@/lib/admin-guard";

export const metadata: Metadata = { title: "Dashboard · Admin" };

export default async function DashboardPage() {
  const { user } = await requireAdmin();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <SignOutButton />
      </div>
      <p className="mt-4 text-ink-2">Signed in as {user.email}</p>
      <p className="mt-2 text-sm text-muted">Content management arrives in phase 3.</p>
    </>
  );
}

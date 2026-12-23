import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin-guard";

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
      <Suspense fallback={<p className="text-muted">Checking your session…</p>}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </main>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { unreadMessageCount } from "@/admin/queries";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/admin-guard";

// Every dashboard page waits for the login check, so navigations here can't be instant (on purpose).
export const instant = false;

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function AdminFrame({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const unread = await unreadMessageCount();
  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 px-4 py-6 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-12 md:px-8 md:py-10">
      <aside className="min-w-0">
        <AdminNav unread={unread} />
      </aside>
      <main id="main" className="min-w-0">
        {children}
      </main>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-muted">Checking your session…</p>}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}

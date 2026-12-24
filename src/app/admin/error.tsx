"use client";

import Link from "next/link";
import { button } from "@/components/ui/styles";

// Catches failures of the dashboard's frame itself (checking the session needs the
// database), where the dashboard's own error screen can't show.
export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-16">
      <h1 className="text-3xl font-bold">This page couldn&apos;t load</h1>
      <p className="mt-3 text-ink-2">
        The dashboard can&apos;t reach its database right now, or something went wrong on the server. Your saved content is
        not affected. Try again in a minute.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={button.primary}>
          Try again
        </button>
        <Link href="/" prefetch={false} className={button.secondary}>
          Go to the site
        </Link>
      </div>
    </main>
  );
}

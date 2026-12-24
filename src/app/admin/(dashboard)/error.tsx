"use client";

import Link from "next/link";
import { button } from "@/components/ui/styles";

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <>
      <h1 className="text-3xl font-bold">This page couldn&apos;t load</h1>
      <p className="mt-3 max-w-xl text-ink-2">
        Something went wrong on the server, or the database can&apos;t be reached. Your saved content is not affected. Try
        again, or go back to the overview.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={button.primary}>
          Try again
        </button>
        <Link href="/admin" className={button.secondary}>
          Back to the overview
        </Link>
      </div>
    </>
  );
}

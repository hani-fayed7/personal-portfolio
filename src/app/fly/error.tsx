"use client";

import Link from "next/link";
import { Main } from "@/components/site/Main";

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Main>
      <div className="site-page">
        <h1>This page couldn&apos;t load</h1>
        <p className="site-lead">
          Something went wrong on the server. Try again, or come back in a few minutes.
        </p>
        <div className="site-actions">
          <button type="button" onClick={reset} className="site-button">
            Try again
          </button>
          <Link href="/fly" className="site-button" data-quiet="">
            Go to the home page
          </Link>
        </div>
      </div>
    </Main>
  );
}

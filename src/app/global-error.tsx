"use client";

import "./globals.css";

// Shown only if the site's outermost layout itself fails; it replaces the whole page.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en" data-theme="light">
      <body className="flex min-h-screen flex-col items-start justify-center gap-6 px-8">
        <h1 className="text-4xl font-bold tracking-tight">This page couldn&apos;t load</h1>
        <p className="max-w-xl text-lg text-ink-2">Something went wrong on the server. Try again, or come back in a few minutes.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="rounded bg-ink px-5 py-3 font-medium text-paper">
            Try again
          </button>
          {/* A plain link on purpose: the app around it is what failed. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="rounded border border-ink/30 px-5 py-3 font-medium">
            Go to the home page
          </a>
        </div>
      </body>
    </html>
  );
}

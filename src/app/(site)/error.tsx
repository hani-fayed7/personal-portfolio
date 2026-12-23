"use client";

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-24 md:px-10">
      <h1 className="text-4xl font-bold tracking-tight md:text-6xl">This page couldn&apos;t load</h1>
      <p className="mt-6 max-w-xl text-lg text-ink-2">
        Something went wrong on the server. Try again, or come back in a few minutes.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-10 inline-flex min-h-12 items-center rounded bg-ink px-6 font-medium text-paper hover:bg-accent"
      >
        Try again
      </button>
    </div>
  );
}

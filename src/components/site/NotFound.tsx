import Link from "next/link";

export function NotFound() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-24 md:px-10 md:py-32">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="mt-4 text-5xl font-bold tracking-tight md:text-7xl">This page doesn&apos;t exist</h1>
      <p className="mt-6 max-w-xl text-lg text-ink-2">
        The address may be mistyped, or the page may have moved.
      </p>
      <Link
        href="/"
        className="mt-10 inline-flex min-h-12 items-center rounded bg-ink px-6 font-medium text-paper hover:bg-accent"
      >
        Go to the home page
      </Link>
    </div>
  );
}

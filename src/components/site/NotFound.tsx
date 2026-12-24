import Link from "next/link";
import { button } from "@/components/ui/styles";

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
        className={`${button.primary} ${button.large} mt-10`}
      >
        Go to the home page
      </Link>
    </div>
  );
}

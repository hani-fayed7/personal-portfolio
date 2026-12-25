import Link from "next/link";

export function NotFound() {
  return (
    <div className="site-page">
      <p className="site-meta">404</p>
      <h1>This page doesn&apos;t exist</h1>
      <p className="site-lead">The address may be mistyped, or the page may have moved.</p>
      <p className="site-actions">
        <Link href="/" className="site-button">
          Go to the home page
        </Link>
      </p>
    </div>
  );
}

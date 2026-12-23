import type { SiteSettingsData } from "@/content/schemas";

export function Opening({ site }: { site: SiteSettingsData }) {
  const [first, ...rest] = site.name.split(" ");
  return (
    <section aria-labelledby="opening-name" className="blueprint-grid relative">
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-16 md:px-10 md:pb-28 md:pt-24">
        <p className="text-lg text-ink-2 md:text-xl">
          {site.role} in {site.location}
        </p>
        <h1
          id="opening-name"
          className="mt-6 text-[clamp(4.25rem,17vw,11.5rem)] font-bold leading-[0.86] tracking-[-0.05em]"
        >
          {first}{" "}
          <br />
          {rest.join(" ")}
        </h1>
        <p data-testid="intro" className="mt-10 max-w-2xl text-xl leading-snug text-ink-2 md:text-2xl">
          {site.intro}
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a
            href="#work"
            className="inline-flex min-h-13 items-center rounded bg-ink px-6 text-base font-medium text-paper hover:bg-accent"
          >
            View my work
          </a>
          {site.cvMediaId ? (
            <a
              href="/cv"
              className="inline-flex min-h-13 items-center rounded border-2 border-ink bg-paper px-6 text-base font-medium hover:border-accent hover:text-accent"
            >
              Download CV
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}

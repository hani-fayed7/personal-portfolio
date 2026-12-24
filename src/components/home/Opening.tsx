import type { SiteSettingsData } from "@/content/schemas";
import { BlueprintLoader } from "./BlueprintLoader";
import { BlueprintStill } from "./BlueprintStill";
import { OpeningSequence } from "./OpeningSequence";

export function Opening({ site }: { site: SiteSettingsData }) {
  const [first, ...rest] = site.name.split(" ");
  return (
    <section aria-labelledby="opening-name" className="blueprint-grid relative overflow-x-clip">
      <div className="pointer-events-none absolute bottom-0 right-0 top-16 z-20 hidden w-[40%] lg:block">
        <BlueprintLoader />
      </div>
      <div className="relative z-10 mx-auto max-w-6xl px-5 pb-20 pt-16 md:px-10 md:pb-28 md:pt-24">
        <p data-check-target="role" className="w-fit text-lg text-ink-2 md:text-xl">
          {site.role}
        </p>
        <h1
          id="opening-name"
          data-check-target="name"
          className="mt-6 w-fit text-[clamp(4.25rem,17vw,11.5rem)] font-bold leading-[0.86] tracking-[-0.05em]"
        >
          {first}{" "}
          <br />
          {rest.join(" ")}
        </h1>
        <p data-testid="intro" data-check-target="intro" className="mt-10 max-w-2xl text-xl leading-snug text-ink-2 md:text-2xl">
          {site.intro}
        </p>
        <div data-check-target="buttons" className="mt-10 flex w-fit flex-wrap gap-3">
          <a
            href="#projects"
            className="inline-flex min-h-13 items-center rounded bg-ink px-6 text-base font-medium text-paper hover:bg-accent"
          >
            View my projects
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
        <BlueprintStill />
      </div>
      <OpeningSequence />
    </section>
  );
}

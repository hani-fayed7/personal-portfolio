"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CertificationData } from "@/content/schemas";

type Certification = CertificationData & { id: string };

function Arrow({ direction }: { direction: "left" | "right" }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d={direction === "left" ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
    </svg>
  );
}

/** Certifications as slides: scroll or swipe, or use the buttons. Nothing moves by itself. */
export function CertificationsCarousel({ certifications }: { certifications: Certification[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () =>
      // Safari reports fractional positions, so allow a few pixels either side.
      setEdges({
        start: element.scrollLeft <= 8,
        end: element.scrollLeft >= element.scrollWidth - element.clientWidth - 8,
      });
    update();
    element.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      element.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  function move(direction: 1 | -1) {
    const element = track.current;
    if (!element) return;
    const slide = element.querySelector("[aria-roledescription=slide]");
    const step = (slide?.getBoundingClientRect().width ?? 300) + 16;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * step, behavior: reduce ? "auto" : "smooth" });
  }

  const buttonClass =
    "grid size-11 place-items-center rounded-full border border-ink/20 bg-paper text-ink transition-colors hover:border-ink hover:bg-grid disabled:opacity-30 disabled:hover:border-ink/20 disabled:hover:bg-paper";

  return (
    <section aria-roledescription="carousel" aria-label="Certifications">
      <div
        ref={track}
        tabIndex={0}
        className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-3 outline-none [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-accent"
      >
        {certifications.map((certification, index) => (
          <div
            key={certification.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${certifications.length}`}
            data-tilt
            className="flex w-[17rem] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-ink/15 bg-paper sm:w-[19rem]"
          >
            <div className="relative aspect-[4/3] border-b border-ink/10 bg-grid/60">
              {certification.imageMediaId ? (
                <Image
                  src={`/media/${certification.imageMediaId}`}
                  alt={`${certification.name} certificate`}
                  fill
                  sizes="19rem"
                  className="object-contain p-2"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-accent" aria-hidden="true">
                  <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                    <circle cx="12" cy="9" r="5.5" />
                    <path d="m9.5 13.8-1.6 7 4.1-2.3 4.1 2.3-1.6-7" />
                    <path d="m10 9 1.4 1.4L14.2 7.6" />
                  </svg>
                  <span className="font-mono text-xs text-muted">
                    {index + 1} / {certifications.length}
                  </span>
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col gap-1 p-4">
              <p className="font-bold leading-snug">{certification.name}</p>
              {certification.issuer ? <p className="text-sm text-muted">{certification.issuer}</p> : null}
              {certification.url ? (
                <a
                  href={certification.url}
                  aria-label={`View the ${certification.name} certificate`}
                  className="mt-auto pt-3 text-sm font-medium text-accent underline-offset-4 hover:underline"
                >
                  View certificate
                </a>
              ) : null}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" aria-label="Previous certifications" disabled={edges.start} onClick={() => move(-1)} className={buttonClass}>
          <Arrow direction="left" />
        </button>
        <button type="button" aria-label="Next certifications" disabled={edges.end} onClick={() => move(1)} className={buttonClass}>
          <Arrow direction="right" />
        </button>
      </div>
    </section>
  );
}

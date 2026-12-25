"use client";

import { useRef } from "react";
import { specimenFonts } from "./fonts";
import { Buttons, Checks, Header, Intro, Name, Portrait, RunButton, Score, Skip, StageExtras, Straighten, useMix, type SiteText } from "./mix";

// Specimen: a natural history museum, except the insects are software bugs. Each beetle is a
// different kind; caught ones are pinned in a tray with their name. Sage and deep green, a
// bookish serif, marigold for the one thing to press.

const kinds = [
  { name: "Typo", shell: "#0f7a5a", skin: "#0c2a22", eyes: "#f2a93b", metal: 0.65 },
  { name: "Flaky test", shell: "#b4552d", skin: "#2b150c", eyes: "#f6f8f2", metal: 0.6 },
  { name: "Race condition", shell: "#2c4fa3", skin: "#101a33", eyes: "#f2a93b", metal: 0.65 },
  { name: "Regression", shell: "#8c2f52", skin: "#2a0f1a", eyes: "#f6f8f2", metal: 0.6 },
  { name: "Off by one", shell: "#c79a1e", skin: "#33270a", eyes: "#f6f8f2", metal: 0.7 },
  { name: "Overflow", shell: "#3a3f46", skin: "#141619", eyes: "#e4472a", metal: 0.6 },
];

export default function Specimen({ site }: { site: SiteText }) {
  const stage = useRef<HTMLElement>(null);
  const mix = useMix(stage, {
    bugs: kinds,
    bugSize: 38,
    floor: () => 26,
    tray: (index) => document.querySelector<HTMLElement>(`[data-tray="${index}"]`),
    tilt: { x: 32, z: -10 },
  });
  return (
    <div className={`skin skin-specimen ${specimenFonts}`}>
      <section ref={stage} aria-label="Opening" className="mix-stage">
        <div className="mix-sheet">
          <Header />
          <div className="specimen-copy">
            <p className="mix-role">{site.role}</p>
            <Name name={site.name} />
            <Intro text={site.intro} />
            <Buttons />
          </div>
        </div>
        <aside aria-label="Page checks" className="mix-panel specimen-case">
          <ol className="specimen-tray">
            {kinds.map((kind, index) => (
              <li key={kind.name} data-full={mix.caught.includes(index) ? "yes" : undefined}>
                <span data-tray={index} className="specimen-pin" />
                <span className="specimen-name">{kind.name}</span>
              </li>
            ))}
          </ol>
          <div className="mix-panel-top">
            <RunButton mix={mix} />
            <Score mix={mix} />
          </div>
          <Checks mix={mix} />
          <Skip mix={mix} />
        </aside>
        <div className="specimen-floor" aria-hidden="true" />
        <StageExtras mix={mix} />
      </section>
      <section className="specimen-about">
        <div>
          <h2>About</h2>
          <p>{site.about}</p>
        </div>
        <Straighten className="specimen-plate">
          <Portrait site={site} className="block aspect-[5/6] w-full object-cover" />
        </Straighten>
      </section>
    </div>
  );
}

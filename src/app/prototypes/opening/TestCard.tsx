"use client";

import { useRef } from "react";
import { cardFonts } from "./fonts";
import { Buttons, Checks, Header, Intro, Name, Portrait, RunButton, Score, Skip, StageExtras, Straighten, useMix, type SiteText } from "./mix";

// Test card: the picture television stations showed to check that everything worked. Indigo,
// colour bars for a floor, and the name as solid 3D letters that catch the light, follow the
// mouse, and fall like toy blocks. The controls run along the top like a broadcast desk.

const letters = ["#ffd23f", "#35d6ed", "#ff6fb1", "#f7f4ff", "#ff8a3d"];
const look = (shell: string) => ({ shell, skin: "#120a3d", eyes: "#ffd23f", metal: 0.15 });

export default function TestCard({ site }: { site: SiteText }) {
  const stage = useRef<HTMLElement>(null);
  const mix = useMix(stage, {
    bugs: ["#35d6ed", "#ff6fb1", "#ffd23f", "#35d6ed", "#ff6fb1", "#ffd23f"].map(look),
    bugSize: 36,
    floor: (element) => (element.offsetWidth < 768 ? 34 : 52),
    letters3d: { font: () => import("./unbounded-shapes.json").then((file) => file.default), colors: letters, depth: 38 },
    tilt: { x: 38, z: 0 },
  });
  return (
    <div className={`skin skin-card ${cardFonts}`}>
      <section ref={stage} aria-label="Opening" className="mix-stage">
        <div className="card-pattern" aria-hidden="true" />
        <div className="mix-sheet">
          <Header />
          <div className="card-copy">
            <Name name={site.name} />
            <p className="mix-role">{site.role}</p>
            <Intro text={site.intro} />
            <Buttons />
          </div>
        </div>
        <aside aria-label="Page checks" className="mix-panel card-desk">
          <RunButton mix={mix} />
          <Checks mix={mix} />
          <div className="card-desk-end">
            <Score mix={mix} />
            <Skip mix={mix} />
          </div>
        </aside>
        <div className="card-bars" aria-hidden="true">
          {["#f7f4ff", "#ffd23f", "#35d6ed", "#54d98c", "#ff6fb1", "#ff5a4e", "#4f6bff"].map((color) => (
            <span key={color} style={{ background: color }} />
          ))}
        </div>
        <StageExtras mix={mix} />
      </section>
      <section className="card-about">
        <Straighten className="card-photo">
          <Portrait site={site} className="block aspect-square w-full object-cover" />
        </Straighten>
        <div>
          <h2>About</h2>
          <p>{site.about}</p>
        </div>
      </section>
    </div>
  );
}

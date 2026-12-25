"use client";

import { useRef } from "react";
import * as THREE from "three";
import { crashFonts } from "./fonts";
import { Buttons, Checks, Header, Intro, Name, Portrait, RunButton, Score, Skip, StageExtras, Straighten, useMix, type SiteText } from "./mix";

// Crash test: the page is the thing being tested. Signal yellow, black, extra-wide letters.
// The quartered markers used on crash-test dummies sit where each letter is to be grabbed,
// and on the place it belongs. Two heavy test balls fall in with the page and can be thrown.

const quarters = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext("2d")!;
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 2; row += 1) {
      context.fillStyle = (column + row) % 2 ? "#141414" : "#fffdf4";
      context.fillRect(column * 256, row * 256, 256, 256);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};
const look = { shell: "#d6281a", skin: "#1b1210", eyes: "#fffdf4", metal: 0.1 };

export default function CrashTest({ site }: { site: SiteText }) {
  const stage = useRef<HTMLElement>(null);
  const mix = useMix(stage, {
    bugs: [look, look, look, look, look, look],
    bugSize: 34,
    floor: () => 34,
    balls: [
      { radius: 58, texture: quarters },
      { radius: 34, texture: quarters },
    ],
    tilt: { x: 36, z: 8 },
  });
  return (
    <div className={`skin skin-crash ${crashFonts}`}>
      <section ref={stage} aria-label="Opening" className="mix-stage">
        <div className="mix-sheet">
          <Header />
          <Name name={site.name} />
          <div className="crash-copy">
            <p className="mix-role">{site.role}</p>
            <Intro text={site.intro} />
            <Buttons />
          </div>
        </div>
        <aside aria-label="Page checks" className="mix-panel crash-panel">
          <div className="mix-panel-top">
            <RunButton mix={mix} />
            <Score mix={mix} />
          </div>
          <Checks mix={mix} />
          <Skip mix={mix} />
        </aside>
        <div className="crash-floor" aria-hidden="true" />
        <StageExtras mix={mix} />
      </section>
      <section className="crash-about">
        <Straighten className="crash-photo">
          <Portrait site={site} className="block aspect-[4/5] w-full object-cover" />
        </Straighten>
        <div>
          <h2>About</h2>
          <p>{site.about}</p>
        </div>
      </section>
    </div>
  );
}

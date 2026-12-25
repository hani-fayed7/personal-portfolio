import * as THREE from "three";
import { ease, mix, V, type Layout, type View } from "./view";

// Side: a landscape cut open and seen from the side. It slides past as you scroll, the bug runs
// along the top, and the text is written on the ground under each object.

export const STEP = 13;
export const BLOCK = 11.6;
export const FRONT = 3;
const heightOf = (index: number) => (index ? 1.3 + 1.25 * Math.sin(index * 1.9) : 0);

export const side: View = {
  id: "side",
  text: "ground",
  fov: 24,
  letterSize: 1.95,
  letterDepth: 0.6,
  shadow: 11,
  lay(count) {
    const places = Array.from({ length: count }, (_, index) => ({ position: V(index * STEP, heightOf(index), 0), turn: 0, size: 1.05 }));
    const path: Layout["path"] = [{ at: V(-14, -0.6, 2) }, { at: V(-7, -0.7, 2) }];
    places.forEach(({ position: at }, index) => {
      const last = index === count - 1;
      path.push({ at: V(at.x - BLOCK / 2 - 0.05, at.y - 0.05, 2.1) }, { at: V(at.x - BLOCK / 2 + 0.7, at.y, 2.1) });
      if (last) path.push({ at: V(at.x - 2.1, at.y + 0.04, 0.9), stop: index });
      else path.push({ at: V(at.x + (index ? 2.7 : -3.6), at.y, 2.1), stop: index }, { at: V(at.x + BLOCK / 2 - 0.7, at.y, 2.1) }, { at: V(at.x + BLOCK / 2 + 0.05, at.y - 0.05, 2.1) }, { at: V(at.x + STEP / 2, Math.min(at.y, heightOf(index + 1)) - 0.3, 2.1) });
    });
    return { places, path };
  },
  shot(layout, along, aspect, narrow, finish, out) {
    const last = layout.places.length - 1;
    const index = Math.min(last - 1, Math.max(0, Math.floor(along)));
    const part = Math.min(1, along - index);
    const from = layout.places[index].position;
    const to = layout.places[index + 1].position;
    const x = mix(from.x, to.x, part);
    const ground = mix(from.y, to.y, ease(part, 0.15, 0.85));
    // Always the same stretch of land across the window, so the ground is as wide as the text on it.
    // In a low window everything is a little smaller, which leaves more room for the text.
    const low = narrow ? 0 : Math.min(1, Math.max(0, aspect - 1.75) * 3);
    const across = narrow ? 11.6 : Math.max(15.4, 15.4 * (aspect / 1.75)) * (1 + low * 0.1);
    const away = across / 2 / (Math.tan(THREE.MathUtils.degToRad(24 / 2)) * aspect);
    out.eye.set(x, ground + 1.7, FRONT + away);
    out.look.set(x, ground + 1.7, 0);
    out.shift = [0, narrow ? -0.16 : 0.135 + low * 0.05];
    out.fog = [away + 9, away + 39];
  },
  build(group, parts, built) {
    parts.forEach(({ holder }, index) => {
      const delay = parts.length > 1 ? (index / (parts.length - 1)) * 0.5 : 0;
      const landed = ease(built, delay, delay + 0.5);
      holder.visible = landed > 0;
      holder.position.y = (1 - landed) * 6.5;
    });
  },
  scenery(kit, layout) {
    const land = layout.places.map(({ position: at }) => kit.box(BLOCK, 16, FRONT * 2, kit.land, at.x, at.y - 8, 0, 0.12));
    // Pale hills far behind, which move slower and give the picture its depth.
    const hills = Array.from({ length: layout.places.length * 2 }, (_, index) => {
      const tall = 3.5 + 3.2 * Math.abs(Math.sin(index * 2.3));
      const hill = kit.box(4 + 2 * Math.abs(Math.cos(index * 1.7)), 20, 3, kit.pale, index * 8 - 14, tall - 10, -17 - (index % 3) * 5, 0.1);
      hill.castShadow = false;
      return hill;
    });
    return [...land, ...hills];
  },
};

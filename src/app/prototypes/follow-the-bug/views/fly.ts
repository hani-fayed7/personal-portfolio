import * as THREE from "three";
import { ease, reader, V, type Layout, type View } from "./view";

// Fly: the camera follows the line into the distance. Every object hangs apart like an exploded
// drawing and fits together as you arrive. The text scrolls past on the other side.

const DEPTH = 17;
const sideOf = (index: number) => (index % 2 ? 1 : -1);

type Rails = { eye: ReturnType<typeof reader>; look: ReturnType<typeof reader> };
const rails = new WeakMap<Layout, Map<number, Rails>>();

function railsFor(layout: Layout, reach: number) {
  const known = rails.get(layout) ?? new Map<number, Rails>();
  rails.set(layout, known);
  const key = Math.round(reach * 100);
  const found = known.get(key);
  if (found) return found;
  const eye: THREE.Vector3[] = [];
  const look: THREE.Vector3[] = [];
  layout.places.forEach(({ position: at }, index) => {
    const side = sideOf(index);
    const last = index === layout.places.length - 1;
    if (index === 0) {
      eye.push(V(0, 2.5, 12.2 * reach), V(5.4, 3.4, 0.5));
      look.push(V(0, 1.35, 0), V(2.4, 1.3, -DEPTH + 5));
      return;
    }
    eye.push(V(at.x + (last ? 0 : side * 0.6), 2.9, at.z + 9.4 * reach));
    look.push(V(at.x, 1.45, at.z));
    if (last) return;
    eye.push(V(at.x - side * 4, 2.8, at.z + 0.6));
    look.push(V(-side * 2.6, 1.3, at.z - DEPTH + 5));
  });
  const made = { eye: reader(eye), look: reader(look) };
  known.set(key, made);
  return made;
}

const lift = V(0, 0, 0);

export const fly: View = {
  id: "fly",
  text: "flow",
  fov: 40,
  letterSize: 2.05,
  letterDepth: 0.55,
  shadow: 9,
  lay(count, start) {
    const places = Array.from({ length: count }, (_, index) => ({
      position: V(index ? sideOf(index) * 3.4 : 0, 0, -index * DEPTH),
      turn: index ? -sideOf(index) * 0.22 : 0,
      size: 1,
    }));
    const path: Layout["path"] = [
      // Out of the "y", back under the name like the underline of a signature, then away.
      { at: start },
      { at: V(start.x - 0.3, start.y, start.z) },
      { at: V(start.x - 0.6, start.y, start.z) },
      { at: V(start.x - 0.9, start.y, start.z + 0.01) },
      { at: V(start.x - 2.1, start.y * 0.7, start.z + 0.2) },
      { at: V(-2.4, 0.05, 0.85) },
      { at: V(-4.7, 0.04, 1) },
      { at: V(-5.6, 0.04, 1.75) },
      { at: V(-4.7, 0.04, 2.6) },
      { at: V(1.2, 0.04, 2.9), stop: 0 },
      { at: V(6.6, 0, 1.6) },
      { at: V(6.8, 0, -5) },
    ];
    places.forEach(({ position: at }, index) => {
      if (!index) return;
      const side = sideOf(index);
      path.push({ at: V(at.x + side * 4.6, 0, at.z + 7) }, { at: V(at.x + side * 3.6, 0, at.z + 3.9) });
      if (index === count - 1) {
        path.push({ at: V(at.x + side * 1.25, 0.04, at.z + 1.7), stop: index });
        return;
      }
      path.push({ at: V(at.x - side * 0.2, 0, at.z + 2.7), stop: index }, { at: V(at.x - side * 3.6, 0, at.z + 0.8) }, { at: V(at.x - side * 5.4, 0.7, at.z - 4) });
    });
    return { places, path };
  },
  shot(layout, along, aspect, narrow, finish, out) {
    const reach = Math.min(2.2, Math.max(1, (narrow ? 1.35 : 1.6) / aspect));
    const { eye, look } = railsFor(layout, reach);
    out.fog = [13 * reach, 37 * reach];
    eye(along * 2, out.eye);
    look(along * 2, out.look);
    // The object sits right or left of the middle, and the text takes the other side.
    const index = Math.floor(along);
    const at = (stop: number) => (stop <= 0 || narrow ? 0 : sideOf(stop) * 0.2);
    out.shift = [at(index) + (at(index + 1) - at(index)) * ease(along - index, 0.1, 0.9), narrow ? 0 : (0.15 + Math.min(0.05, Math.max(0, aspect - 1.6) * 0.1)) * (1 - Math.min(1, along))];
  },
  build(group, parts, built) {
    const apart = 1 - built;
    for (const { holder, middle } of parts) {
      lift.copy(middle).multiplyScalar(0.55).add({ x: 0, y: 0.35, z: 0 } as THREE.Vector3);
      holder.position.copy(lift).multiplyScalar(apart);
      holder.rotation.set(0, apart * 0.5 * Math.sign(middle.x || 1), apart * 0.16 * Math.sign(middle.x || 1));
    }
  },
};

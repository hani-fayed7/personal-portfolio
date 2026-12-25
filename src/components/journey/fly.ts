import * as THREE from "three";
import type { Section } from "./line";

// The world: where things stand, how the line runs between them and how the camera travels. The
// camera follows the line into the distance. Every object hangs apart like an exploded drawing
// and fits together as you arrive. The text scrolls past on the other side.

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export type Place = { position: THREE.Vector3; turn: number };
export type PathPoint = { at: THREE.Vector3; stop?: number };
export type Layout = { places: Place[]; path: PathPoint[] };
export type Shot = {
  eye: THREE.Vector3;
  look: THREE.Vector3;
  /** Moves the picture sideways and up, as a share of the window. */
  shift: [number, number];
  /** Where things start to fade into the paper, and where they are gone. */
  fog: [number, number];
};

export const FIELD_OF_VIEW = 40;
/** The name: how tall its letters are (smaller for a long name), and how deep. */
export const LETTER = { size: 2.05, depth: 0.55 };
/** How far the plinth lifts the letters. */
export const raised = (size: number) => size * 0.24;
/** Half the width of the area that gets shadows. */
export const SHADOW = 9;
/** Half the thickness of the round line. */
const THICK = 0.095;

const DEPTH = 17;
const sideOf = (index: number) => (index % 2 ? 1 : -1);

/** Reads a smooth curve by point number, so 2.5 is halfway between the third and fourth point. */
function reader(points: THREE.Vector3[]) {
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  return (index: number, out: THREE.Vector3) => curve.getPoint(clamp(index / (points.length - 1), 0, 1), out);
}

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

/** `tail` is where the last "y" of the name ends, measured from the name's own middle. `size` is that of its letters. */
export function lay(count: number, tail: THREE.Vector3, size: number): Layout {
  const start = V(tail.x, raised(size) + tail.y - 0.1, LETTER.depth / 2);
  const places = Array.from({ length: count }, (_, index) => ({
    position: V(index ? sideOf(index) * 3.4 : 0, 0, -index * DEPTH),
    turn: index ? -sideOf(index) * 0.22 : 0,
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
}

/** The shot at a point of the journey; `aspect` is width / height of the picture. */
export function shoot(layout: Layout, along: number, aspect: number, narrow: boolean, out: Shot) {
  const reach = Math.min(2.2, Math.max(1, (narrow ? 1.35 : 1.6) / aspect));
  const { eye, look } = railsFor(layout, reach);
  out.fog = [13 * reach, 37 * reach];
  eye(along * 2, out.eye);
  look(along * 2, out.look);
  // The object sits right or left of the middle, and the text takes the other side.
  const index = Math.floor(along);
  const at = (stop: number) => (stop <= 0 || narrow ? 0 : sideOf(stop) * 0.2);
  out.shift = [at(index) + (at(index + 1) - at(index)) * smoothstep(along - index, 0.1, 0.9), narrow ? 0 : (0.15 + Math.min(0.05, Math.max(0, aspect - 1.6) * 0.1)) * (1 - Math.min(1, along))];
}

const lift = V(0, 0, 0);

/** Puts the pieces of one object where they belong when it is `built` (0 to 1). */
export function assemble(parts: { holder: THREE.Object3D; middle: THREE.Vector3 }[], built: number) {
  const apart = 1 - built;
  for (const { holder, middle } of parts) {
    lift.copy(middle).multiplyScalar(0.55).add({ x: 0, y: 0.35, z: 0 } as THREE.Vector3);
    holder.position.copy(lift).multiplyScalar(apart);
    holder.rotation.set(0, apart * 0.5 * Math.sign(middle.x || 1), apart * 0.16 * Math.sign(middle.x || 1));
  }
}

/** The line's shape along the way: the flat bar of the "y" that slowly turns round. `marks` says
    how far along it the first stops are, `total` how long it is. */
export function sectionAt(at: number, marks: number[], total: number, size: number): Section {
  // The tail of the "y" is 0.11 high and as deep as the letters, plus the soft edge all letters have.
  const letter = { tall: size * 0.067, deep: LETTER.depth / 2 + size * 0.02 };
  const turned = smoothstep(at, marks[0] * 0.12, marks[0] * 0.5);
  const tall = lerp(letter.tall, THICK, smoothstep(at, lerp(marks[0], marks[1], 0.3), marks[1]));
  // It starts just inside the letter and rises out of its surface, so no edge shows.
  const risen = lerp(0.98, 1.012, smoothstep(at * total, 0, 0.26));
  return { tall: tall * risen, deep: lerp(letter.deep, tall, turned) * risen, square: lerp(24, 2, turned ** 0.35) };
}

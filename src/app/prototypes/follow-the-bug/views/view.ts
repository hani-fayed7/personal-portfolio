import * as THREE from "three";
import type { Kit } from "../kit";

// What makes one version different from the next: where things stand, how the line runs between
// them, how the camera travels, where the text sits and how an object comes to life.

export type Place = { position: THREE.Vector3; turn: number; size: number };
export type PathPoint = { at: THREE.Vector3; stop?: number };
export type Layout = { places: Place[]; path: PathPoint[] };
export type Shot = { eye: THREE.Vector3; look: THREE.Vector3; /** Moves the picture sideways and up, as a share of the window. */ shift: [number, number]; /** Where things start to fade into the paper, and where they are gone. */ fog: [number, number] };

export type View = {
  id: "fly" | "map" | "side";
  /** "flow": the text scrolls past. "sheet": it swaps in a fixed sheet. "ground": it travels with the world. */
  text: "flow" | "sheet" | "ground";
  fov: number;
  letterSize: number;
  letterDepth: number;
  flatLetters?: boolean;
  /** Half the width of the area that gets shadows. */
  shadow: number;
  /** `start` is the end of the tail of the "y" in the name, on the ground. */
  lay: (count: number, start: THREE.Vector3) => Layout;
  /** The shot at a point of the journey; `aspect` is width / height of the picture, `finish` goes to 1 once the bug is caught. */
  shot: (layout: Layout, along: number, aspect: number, narrow: boolean, finish: number, out: Shot) => void;
  /** Puts the pieces of one object where they belong when it is `built` (0 to 1). */
  build: (group: THREE.Group, parts: { holder: THREE.Object3D; middle: THREE.Vector3 }[], built: number) => void;
  scenery?: (kit: Kit, layout: Layout) => THREE.Object3D[];
};

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const ease = (value: number, from: number, to: number) => THREE.MathUtils.smoothstep(value, from, to);
export const mix = THREE.MathUtils.lerp;

/** Reads a smooth curve by point number, so 2.5 is halfway between the third and fourth point. */
export function reader(points: THREE.Vector3[]) {
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  return (index: number, out: THREE.Vector3) => curve.getPoint(THREE.MathUtils.clamp(index / (points.length - 1), 0, 1), out);
}

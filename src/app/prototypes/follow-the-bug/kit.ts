import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// The building blocks of the world: a few materials in the site's own colours, and simple shapes.

export type Palette = { paper: string; ink: string; accent: string; body: string; pale: string; grid: string; land: string; route: string };

/** The site's colours, read from the page so the light and dark themes both work. */
export function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => style.getPropertyValue(name).trim();
  const dark = document.documentElement.dataset.theme === "dark";
  return {
    paper: read("--paper"),
    ink: read("--ink"),
    accent: read("--accent"),
    body: dark ? "#223354" : "#ffffff",
    pale: dark ? "#33486a" : "#cfe2f6",
    grid: dark ? "#1f2a3d" : "#dde5ef",
    land: dark ? "#0d1a33" : "#f1f7fe",
    route: dark ? "#2c3b55" : "#c3d6ea",
  };
}

export type Kit = {
  /** White model material, pale blue, blue and ink. */
  body: THREE.MeshStandardMaterial;
  pale: THREE.MeshStandardMaterial;
  blue: THREE.MeshStandardMaterial;
  ink: THREE.MeshStandardMaterial;
  land: THREE.MeshStandardMaterial;
  route: THREE.MeshStandardMaterial;
  recolour: (palette: Palette) => void;
  box: (w: number, h: number, d: number, material: THREE.Material, x?: number, y?: number, z?: number, round?: number) => THREE.Mesh;
  tube: (radius: number, height: number, material: THREE.Material, x?: number, y?: number, z?: number, top?: number) => THREE.Mesh;
  ball: (radius: number, material: THREE.Material, x?: number, y?: number, z?: number) => THREE.Mesh;
  ring: (radius: number, thickness: number, material: THREE.Material, x?: number, y?: number, z?: number) => THREE.Mesh;
  wire: (points: [number, number, number][], radius: number, material: THREE.Material, closed?: boolean) => THREE.Mesh;
  /** Anything else that has to be thrown away with the world. */
  keep: <T extends { dispose: () => void }>(thing: T) => T;
  dispose: () => void;
};

export function makeKit(): Kit {
  const things: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(thing: T) => {
    things.push(thing);
    return thing;
  };
  const material = (roughness: number) => keep(new THREE.MeshStandardMaterial({ roughness, metalness: 0 }));
  const body = material(0.72);
  const pale = material(0.7);
  const blue = material(0.42);
  const ink = material(0.5);
  const route = material(0.9);
  const land = material(1);
  const mesh = (geometry: THREE.BufferGeometry, skin: THREE.Material, x = 0, y = 0, z = 0) => {
    const part = new THREE.Mesh(keep(geometry), skin);
    part.position.set(x, y, z);
    part.castShadow = part.receiveShadow = true;
    return part;
  };
  return {
    body,
    pale,
    blue,
    ink,
    route,
    land,
    recolour(palette) {
      body.color.set(palette.body);
      pale.color.set(palette.pale);
      blue.color.set(palette.accent);
      blue.emissive.set(palette.accent);
      blue.emissiveIntensity = 0.22;
      ink.color.set(palette.ink);
      route.color.set(palette.route);
      land.color.set(palette.land);
    },
    box: (w, h, d, skin, x, y, z, round = 0.06) =>
      mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(round, w / 2.05, h / 2.05, d / 2.05)), skin, x, y, z),
    tube: (radius, height, skin, x, y, z, top = radius) => mesh(new THREE.CylinderGeometry(top, radius, height, 40), skin, x, y, z),
    ball: (radius, skin, x, y, z) => mesh(new THREE.SphereGeometry(radius, 24, 16), skin, x, y, z),
    ring: (radius, thickness, skin, x, y, z) => mesh(new THREE.TorusGeometry(radius, thickness, 14, 56), skin, x, y, z),
    wire: (points, radius, skin, closed = false) => {
      const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), closed, "catmullrom", 0.1);
      return mesh(new THREE.TubeGeometry(curve, points.length * 10, radius, 10, closed), skin);
    },
    keep,
    dispose: () => things.forEach((thing) => thing.dispose()),
  };
}

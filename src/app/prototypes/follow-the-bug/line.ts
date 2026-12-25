import * as THREE from "three";

// The blue line of Fly. It leaves the "y" as the same flat bar the letter is made of (same height,
// front and depth), keeps that thickness under the whole name, and slowly turns into a round line.

/** Half the height and half the depth of the line, and how square it is (2 is round, 24 is a bar). */
export type Section = { tall: number; deep: number; square: number };
export const SIDES = 32;

export function makeLine(curve: THREE.Curve<THREE.Vector3>, segments: number, section: (at: number) => Section, share = 1) {
  const positions: number[] = [];
  const normals: number[] = [];
  const faces: number[] = [];
  const middle = new THREE.Vector3();
  const along = new THREE.Vector3();
  const across = new THREE.Vector3();
  const above = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const bend = (value: number, power: number) => Math.sign(value) * Math.abs(value) ** power;
  for (let ring = 0; ring <= segments; ring += 1) {
    const { tall, deep, square } = section(ring / segments);
    // A bar has to catch the light like the flat front of a letter, right up to its corners.
    const lean = (square - 1) * (1 + (square - 2) / 7);
    curve.getPointAt(ring / segments, middle);
    curve.getTangentAt(ring / segments, along);
    across.set(-along.z, 0, along.x).normalize();
    above.crossVectors(across, along).normalize();
    for (let side = 0; side <= SIDES; side += 1) {
      const angle = (side / SIDES) * Math.PI * 2;
      const x = bend(Math.cos(angle), 2 / square);
      const y = bend(Math.sin(angle), 2 / square);
      spot.copy(middle).addScaledVector(across, x * deep * share).addScaledVector(above, y * tall * share);
      positions.push(spot.x, spot.y, spot.z);
      spot.set(0, 0, 0).addScaledVector(across, bend(x, lean) / deep).addScaledVector(above, bend(y, lean) / tall).normalize();
      normals.push(spot.x, spot.y, spot.z);
      if (ring === segments || side === SIDES) continue;
      const a = ring * (SIDES + 1) + side;
      const b = a + SIDES + 1;
      faces.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(faces);
  return geometry;
}

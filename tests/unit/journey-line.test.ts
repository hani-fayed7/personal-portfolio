import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { lay, LETTER } from "@/components/journey/fly";
import { makeKit } from "@/components/journey/kit";
import { makeLetters } from "@/components/journey/models";
import font from "@/components/journey/space-grotesk-shapes.json";

const SIZE = 2;
const sign = (name: string) => makeLetters(makeKit(), name, font, SIZE, 0.5);
/** Where a letter's shape begins and ends, from left to right. */
const edges = (mesh: THREE.Mesh) => {
  const box = new THREE.Box3().setFromObject(mesh);
  return { left: box.min.x, right: box.max.x, bottom: box.min.y };
};

describe("where the blue line starts", () => {
  it("starts inside the tail of the last y", () => {
    const { letters, tail } = sign("Hani Fayed");
    const y = edges(letters[6]);
    expect(tail.x).toBeGreaterThan(y.left);
    expect(tail.x).toBeLessThan(y.right);
    expect(tail.y).toBeLessThan(0);
    expect(tail.y).toBeGreaterThan(y.bottom);
  });

  it("starts under the last letter when the name has no y", () => {
    const { letters, tail } = sign("Sam Reed");
    const d = edges(letters[6]);
    expect(tail.x).toBeGreaterThan(d.left);
    expect(tail.x).toBeLessThan(d.right);
    expect(tail.y).toBeLessThan(d.bottom);
  });

  it("works with a single word", () => {
    const { letters, tail } = sign("Yaya");
    const y = edges(letters[2]);
    expect(letters).toHaveLength(4);
    expect(tail.x).toBeGreaterThan(y.left);
    expect(tail.x).toBeLessThan(y.right);
  });

  it("makes no letters when the font does not have all of them, so the name stays as text", () => {
    const { letters, tail } = sign("Hani 哈");
    expect(letters).toHaveLength(0);
    expect(Number.isFinite(tail.x)).toBe(true);
  });

  it("keeps the line in step with smaller letters", () => {
    const at = (size: number) => lay(3, makeLetters(makeKit(), "Hani Fayed", font, size, LETTER.depth).tail, size).path[0].at.y;
    // The line leaves the "y" at the same place in the letter.
    expect((at(LETTER.size / 2) + 0.1) / (LETTER.size / 2)).toBeCloseTo((at(LETTER.size) + 0.1) / LETTER.size, 5);
  });
});

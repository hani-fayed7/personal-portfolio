import { describe, expect, it } from "vitest";
import * as THREE from "three";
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

  it("leaves out a letter the font does not have, instead of failing", () => {
    expect(sign("Hani 哈").letters).toHaveLength(4);
  });
});

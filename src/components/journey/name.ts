import type { FontData } from "three/examples/jsm/loaders/FontLoader.js";

/** How wide "Hani Fayed" is for letters of size 1. The opening is composed around that width. */
const ROOM = 5.313;
/** A letter from another font, such as an Arabic one. Rather too wide than too narrow. */
const OTHER = 0.8;

/** How wide a name is for letters of size 1, and whether the site's font has all its letters. */
export function measureName(name: string, font: FontData) {
  let width = 0;
  let complete = true;
  for (const letter of name) {
    const glyph = font.glyphs[letter];
    if (!glyph) complete = false;
    width += glyph ? glyph.ha / font.resolution : OTHER;
  }
  return { width, complete };
}

/** The size of the name's letters: 1 is today's, and a longer name gets smaller ones. */
export const fitName = (name: string, font: FontData) => Math.min(1, ROOM / measureName(name, font).width);

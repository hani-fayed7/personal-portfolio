import { Archivo, Figtree, Hanken_Grotesk, Young_Serif } from "next/font/google";
import localFont from "next/font/local";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--f-crash" });
const youngSerif = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--f-serif" });
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--f-hanken" });
const figtree = Figtree({ subsets: ["latin"], variable: "--f-figtree" });
// Unbounded Black, basic letters only, under the SIL Open Font License. `unbounded-shapes.json` holds the same
// letters in the form three.js reads, for the 3D version.
const unbounded = localFont({ src: "./unbounded-black-basic.ttf", weight: "900", variable: "--f-unbounded" });

export const crashFonts = archivo.variable;
export const specimenFonts = `${youngSerif.variable} ${hanken.variable}`;
export const cardFonts = `${unbounded.variable} ${figtree.variable}`;

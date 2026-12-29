import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { MascotLab } from "@/components/prototypes/fix-it/MascotLab";

// The mascot of the "fix it" prototype (phase 5c), by itself: every outfit side by side and
// every move in a loop, on the dark page and on the light one. For judging the figure; kept
// apart from the real pages, out of search engines, and without tests.
export const metadata: Metadata = { title: "Prototype: the mascot", robots: { index: false, follow: false } };

// The prototype's own font, as on its page.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });

export default function MascotLabPage() {
  return <MascotLab fonts={archivo.variable} />;
}

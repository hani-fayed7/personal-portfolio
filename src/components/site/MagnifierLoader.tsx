"use client";

import dynamic from "next/dynamic";
import { QuietBoundary } from "./QuietBoundary";

// Loaded in the browser only, after the page itself.
const Magnifier = dynamic(() => import("./Magnifier"), { ssr: false });

/** The magnifier pointer. If it can't be downloaded, the page keeps the normal one. */
export function MagnifierLoader() {
  return (
    <QuietBoundary>
      <Magnifier />
    </QuietBoundary>
  );
}

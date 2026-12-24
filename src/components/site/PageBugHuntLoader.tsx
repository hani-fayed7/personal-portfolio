"use client";

import dynamic from "next/dynamic";
import { QuietBoundary } from "./QuietBoundary";

// Loaded in the browser only, after the page itself.
const PageBugHunt = dynamic(() => import("./PageBugHunt"), { ssr: false });

/** The bug hunt and its magnifier cursor; `bugs={false}` gives the cursor alone. */
export function PageBugHuntLoader({ bugs = true }: { bugs?: boolean }) {
  return (
    <QuietBoundary>
      <PageBugHunt bugs={bugs} />
    </QuietBoundary>
  );
}

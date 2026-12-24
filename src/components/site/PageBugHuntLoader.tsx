"use client";

import dynamic from "next/dynamic";

// Loaded in the browser only, after the page itself.
const PageBugHunt = dynamic(() => import("./PageBugHunt"), { ssr: false });

export function PageBugHuntLoader() {
  return <PageBugHunt />;
}

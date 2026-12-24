"use client";

import dynamic from "next/dynamic";

// Loaded only in the browser and only on the home page, after the page itself.
const BugGame = dynamic(() => import("./BugGame"), { ssr: false });

export function BugGameLoader() {
  return <BugGame />;
}

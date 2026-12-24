"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { QuietBoundary } from "@/components/site/QuietBoundary";

const BlueprintScene = dynamic(() => import("./BlueprintScene"), { ssr: false });

/** Loads the 3D scene on wide screens with a mouse only, once the browser is idle. */
export function BlueprintLoader() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px) and (pointer: fine)");
    if (!wide.matches) return;
    const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 600));
    const handle = idle(() => setShow(true));
    return () => (window.cancelIdleCallback ?? window.clearTimeout)(handle as number);
  }, []);
  return show ? (
    <QuietBoundary>
      <BlueprintScene />
    </QuietBoundary>
  ) : null;
}

"use client";

import dynamic from "next/dynamic";

/** The versions measure the window and read the address bar, so they run in the browser only. */
export const PrototypeLoader = dynamic(() => import("./Harness"), { ssr: false });

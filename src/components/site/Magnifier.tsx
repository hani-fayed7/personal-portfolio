"use client";

import { useEffect } from "react";
import { startMagnifier } from "./magnifier-pointer";

/** The magnifier pointer, on every page of the site and the dashboard. Loaded by MagnifierLoader. */
export default function Magnifier() {
  useEffect(() => startMagnifier(), []);
  return null;
}

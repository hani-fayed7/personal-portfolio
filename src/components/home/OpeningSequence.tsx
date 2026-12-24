"use client";

import { motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

// The home opening's moment: thin corner brackets snap onto the role, name, intro
// and buttons one by one, each gets [✓], then they fade. About 2 seconds, first
// visit only, never in the way (aria-hidden, no pointer events), and skipped with
// reduced motion. When it ends (or is skipped) it marks the page so the bug game starts.

const SEEN_KEY = "hf-opening-seen";
const STEP = 0.34;

type Box = { top: number; left: number; width: number; height: number };

export function markOpeningDone() {
  document.documentElement.dataset.openingDone = "true";
  window.dispatchEvent(new Event("hf:opening-done"));
}

function Bracket({ corner }: { corner: "tl" | "tr" | "bl" | "br" }) {
  const position = {
    tl: "left-0 top-0 border-l-2 border-t-2",
    tr: "right-0 top-0 border-r-2 border-t-2",
    bl: "bottom-0 left-0 border-b-2 border-l-2",
    br: "bottom-0 right-0 border-b-2 border-r-2",
  }[corner];
  return <span className={`absolute size-3.5 border-accent ${position}`} />;
}

export function OpeningSequence() {
  const layer = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState<Box[] | null>(null);
  const [fading, setFading] = useState(false);

  useLayoutEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Storage blocked: play it, it's short.
    }
    const section = layer.current?.parentElement;
    if (reduce || seen || !section) {
      markOpeningDone();
      return;
    }
    const origin = section.getBoundingClientRect();
    const pad = 10;
    setBoxes(
      [...section.querySelectorAll<HTMLElement>("[data-check-target]")].map((target) => {
        const rect = target.getBoundingClientRect();
        return {
          top: rect.top - origin.top - pad,
          left: rect.left - origin.left - pad,
          width: rect.width + pad * 2,
          height: rect.height + pad * 2,
        };
      }),
    );
  }, []);

  useEffect(() => {
    if (!boxes) return;
    const total = boxes.length * STEP;
    const fade = window.setTimeout(() => setFading(true), (total + 0.45) * 1000);
    const end = window.setTimeout(() => {
      setBoxes(null);
      markOpeningDone();
    }, (total + 0.8) * 1000);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(end);
    };
  }, [boxes]);

  return (
    <div ref={layer} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
      {boxes?.map((box, index) => (
        <motion.div
          key={index}
          data-check-outline=""
          className="absolute"
          style={box}
          initial={{ opacity: 0, scale: 1.08 }}
          animate={fading ? { opacity: 0, scale: 1 } : { opacity: 1, scale: 1 }}
          transition={fading ? { duration: 0.3 } : { delay: index * STEP, duration: 0.16, ease: "easeOut" }}
        >
          <Bracket corner="tl" />
          <Bracket corner="tr" />
          <Bracket corner="bl" />
          <Bracket corner="br" />
          <motion.span
            data-check-mark=""
            className="absolute -top-6 right-0 font-mono text-xs text-accent"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: index * STEP + 0.18, duration: 0.12 }}
          >
            [✓]
          </motion.span>
        </motion.div>
      ))}
    </div>
  );
}

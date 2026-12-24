"use client";

import { useEffect, useRef } from "react";

// A thin line under the header that fills as you scroll: page "coverage".
// Updated once per frame, straight on the DOM (no React re-render).
export function CoverageBar() {
  const bar = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 1;
      if (bar.current) bar.current.style.transform = `scaleX(${progress})`;
      if (label.current) label.current.textContent = `Coverage ${Math.round(progress * 100)}%`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full">
      <span ref={bar} data-coverage-bar="" className="block h-[2px] w-full origin-left bg-accent" style={{ transform: "scaleX(0)" }} />
      <span ref={label} data-coverage-label="" className="absolute right-5 top-1.5 hidden font-mono text-[11px] text-muted md:right-10 md:block">
        Coverage 0%
      </span>
    </div>
  );
}

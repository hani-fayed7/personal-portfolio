"use client";

import { useEffect, useRef } from "react";

/**
 * When the Tests section first scrolls into view, its check marks tick through in order and
 * then the run's result appears (CSS in globals.css, `[data-reveal]`). It is armed only when
 * the section starts below the screen, so nothing visible ever disappears; with reduced
 * motion it never runs. The text is never hidden: only the marks and the result badge.
 */
export function RunReveal({ children }: { children: React.ReactNode }) {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = marker.current?.closest<HTMLElement>("section");
    if (!section || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (section.getBoundingClientRect().top < window.innerHeight) return;
    section.dataset.reveal = "ready";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        section.dataset.reveal = "on";
        observer.disconnect();
      },
      { threshold: 0.2 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <span ref={marker} hidden />
      {children}
    </>
  );
}

"use client";

import { useEffect, useRef } from "react";

// The experience list. As you scroll, a line draws down each job's rule and the job's
// marker fills when the line reaches it. Text is never hidden: the animation only adds
// the line and the marker. Updates run at most once per frame and write to the DOM
// directly (no React re-render). Reduced motion shows the timeline complete.
export function Timeline({ children, className }: { children: React.ReactNode; className?: string }) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const root = list.current;
    if (!root) return;
    const jobs = [...root.querySelectorAll<HTMLElement>("[data-job]")].map((job) => ({
      track: job.querySelector<HTMLElement>("[data-job-track]"),
      line: job.querySelector<HTMLElement>("[data-timeline-line]"),
      marker: job.querySelector<HTMLElement>("[data-job-marker]"),
    }));
    const set = (index: number, progress: number) => {
      const { line, marker } = jobs[index];
      if (line) line.style.transform = `scaleY(${progress})`;
      if (marker) marker.dataset.reached = progress > 0.02 ? "true" : "false";
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      jobs.forEach((_, index) => set(index, 1));
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const anchor = window.innerHeight * 0.6;
      jobs.forEach(({ track }, index) => {
        if (!track) return;
        const rect = track.getBoundingClientRect();
        set(index, Math.min(Math.max((anchor - rect.top) / rect.height, 0), 1));
      });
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
    <ol ref={list} className={className}>
      {children}
    </ol>
  );
}

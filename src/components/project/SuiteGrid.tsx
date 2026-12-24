"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

// A picture of the SauceDemo suite: one square per automated test. When it scrolls into
// view the squares fill one by one, as if the suite were running. It is an illustration,
// never a live result (the caption says so). Without JavaScript or with reduced motion
// all squares are simply filled.
export function SuiteGrid({ count }: { count: number }) {
  const grid = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    grid.current?.querySelectorAll<HTMLElement>("[data-testid=suite-square]").forEach((square) => {
      square.dataset.state = "pending";
    });
  }, []);

  useEffect(() => {
    const element = grid.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const squares = [...element.querySelectorAll<HTMLElement>("[data-testid=suite-square]")];
    let timer = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        let index = 0;
        timer = window.setInterval(() => {
          squares[index].dataset.state = "passed";
          index += 1;
          if (index >= squares.length) window.clearInterval(timer);
        }, 22);
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, []);

  return (
    <figure className="mt-12">
      <div ref={grid} className="grid w-fit grid-cols-16 gap-1.5" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <span
            key={index}
            data-testid="suite-square"
            data-state="passed"
            className="size-3.5 border-[1.5px] border-accent transition-[background-color,transform] duration-200 data-[state=passed]:bg-accent/70 data-[state=pending]:scale-90 data-[state=pending]:bg-transparent sm:size-5"
          />
        ))}
      </div>
      <figcaption className="mt-4 text-sm text-muted">An illustration of the suite&apos;s {count} tests, not a live run.</figcaption>
    </figure>
  );
}

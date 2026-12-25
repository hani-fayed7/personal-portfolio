"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Collapse from "./Collapse";
import Infested from "./Infested";
import Inspector from "./Inspector";
import type { SiteText } from "./shared";
import "./prototype.css";

const variants = [
  { name: "Collapse", Variant: Collapse },
  { name: "Inspector", Variant: Inspector },
  { name: "Infested", Variant: Infested },
];

function requested() {
  const value = Number.parseInt(new URLSearchParams(window.location.search).get("v") ?? "", 10);
  return value >= 1 && value <= variants.length ? value - 1 : 0;
}

export default function Harness({ site, children }: { site: SiteText; children: ReactNode }) {
  const [current, setCurrent] = useState(requested);
  const [run, setRun] = useState(0);
  const picker = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);

  const show = useCallback((index: number) => {
    window.scrollTo({ top: 0, behavior: "instant" });
    setCurrent(index);
    setRun((value) => value + 1);
    const url = new URL(window.location.href);
    url.searchParams.set("v", String(index + 1));
    window.history.replaceState(null, "", url);
  }, []);

  useLayoutEffect(() => {
    const move = () => {
      const item = picker.current?.querySelector<HTMLElement>("[data-active]");
      if (!item || !highlight.current) return;
      highlight.current.style.width = `${item.offsetWidth}px`;
      highlight.current.style.transform = `translateX(${item.offsetLeft}px)`;
    };
    move();
    window.addEventListener("resize", move);
    return () => window.removeEventListener("resize", move);
  }, [current]);

  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => picker.current?.setAttribute("data-ready", ""));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const number = Number.parseInt(event.key, 10);
      if (number >= 1 && number <= variants.length) show(number - 1);
      else if (event.key === "ArrowRight") show((current + 1) % variants.length);
      else if (event.key === "ArrowLeft") show((current - 1 + variants.length) % variants.length);
      else if (event.key === "r" || event.key === "R") show(current);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [current, show]);

  const { Variant } = variants[current];
  return (
    <>
      <main key={`${current}-${run}`}>
        <Variant site={site} />
        {children}
      </main>
      <nav ref={picker} className="proto-picker" aria-label="Prototype variants">
        <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
        {variants.map((variant, index) => (
          <button
            key={variant.name}
            type="button"
            className="proto-picker-item"
            data-active={index === current ? "" : undefined}
            aria-current={index === current ? "true" : undefined}
            onClick={() => show(index)}
          >
            {variant.name}
          </button>
        ))}
        <span className="proto-picker-divider" aria-hidden="true" />
        <button type="button" className="proto-picker-item proto-picker-replay" aria-label="Replay animation (R)" onClick={() => show(current)}>
          ↻
        </button>
      </nav>
    </>
  );
}

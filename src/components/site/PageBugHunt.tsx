"use client";

import { useEffect, useRef, useState } from "react";

// The bug hunt across the whole page. Faint bugs live in the empty space of every
// section (never over text, images or controls). With a mouse, the cursor becomes a
// small magnifier over empty space; clicking or tapping a bug counts it. A fixed
// counter shows progress; found bugs are remembered per page for the visit.
//
// One fixed canvas over the page draws only the bugs in view. Bug positions are kept
// in page coordinates, so they scroll with the content. The pointer lives in refs,
// never in React state. Paused in hidden tabs; still with reduced motion. Decorative:
// hidden from screen readers.

const LENS_RADIUS = 26;
const LENS_ZOOM = 1.8;
const HIT_RADIUS = 22;
const ZONE_PADDING = 14;
/** Anything a bug must stay off, and where clicks belong to the page, not the game. */
const AVOID =
  "h1, h2, h3, h4, p, li, dt, dd, a, button, img, picture, svg, figure, figcaption, input, textarea, select, label, canvas:not([data-page-bugs]), [role=status], [role=alert], [data-bug-avoid]";
const INTERACTIVE = "a, button, input, textarea, select, label, summary, [role=button], [data-bug-avoid], header";

type Bug = { x: number; y: number; vx: number; vy: number; size: number; found: boolean };
type Zone = { left: number; top: number; right: number; bottom: number };

/** A small seeded random generator, so a page's bugs keep their places during a visit. */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function drawBug(context: CanvasRenderingContext2D, x: number, y: number, bug: Bug, color: string, alpha: number) {
  const s = bug.size / 12;
  context.save();
  context.translate(x, y);
  context.rotate(Math.atan2(bug.vy, bug.vx) + Math.PI / 2);
  context.scale(s, s);
  context.globalAlpha = alpha;
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth = 1.4;
  context.lineCap = "round";
  context.beginPath();
  context.ellipse(0, 2, 4.2, 5.6, 0, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.arc(0, -5.6, 2.3, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  for (const side of [-1, 1]) {
    context.moveTo(side * 3.8, -1);
    context.lineTo(side * 7.4, -3.4);
    context.moveTo(side * 4.2, 2);
    context.lineTo(side * 8, 2);
    context.moveTo(side * 3.8, 5);
    context.lineTo(side * 7, 8);
    context.moveTo(side * 1.2, -7.4);
    context.lineTo(side * 2.8, -10);
  }
  context.stroke();
  if (bug.found) {
    context.lineWidth = 1.8;
    context.beginPath();
    context.moveTo(-2.4, 2);
    context.lineTo(-0.6, 3.8);
    context.lineTo(2.8, 0);
    context.stroke();
  }
  context.restore();
}

export default function PageBugHunt() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [found, setFound] = useState(0);
  const [total, setTotal] = useState(0);
  // Bugs owned by other parts of the page (the 3D hero), announced with an event.
  const [extra, setExtra] = useState({ total: 0, found: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const html = document.documentElement;
    const main = document.getElementById("main");
    if (!main) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const magnifier = finePointer && !reduce;
    const key = `hf-bugs:${location.pathname}`;
    const saved = (() => {
      try {
        return JSON.parse(sessionStorage.getItem(key) ?? "null") as { seed: number; found: number[] } | null;
      } catch {
        return null;
      }
    })();
    const seed = saved?.seed ?? Math.floor(Math.random() * 2 ** 31);
    const random = seeded(seed);

    let zones: Zone[] = [];
    let pageWidth = 0;
    let pageHeight = 0;
    let colors = { ink: "#0a1220", accent: "#0068c9", paper: "#ffffff" };
    const bugs: Bug[] = [];
    const pointer = { x: 0, y: 0, lens: false };
    let frame = 0;
    let last = performance.now();

    const readColors = () => {
      const style = getComputedStyle(html);
      colors = {
        ink: style.getPropertyValue("--ink").trim() || colors.ink,
        accent: style.getPropertyValue("--accent").trim() || colors.accent,
        paper: style.getPropertyValue("--paper").trim() || colors.paper,
      };
    };

    const measure = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      pageWidth = document.documentElement.clientWidth;
      pageHeight = document.documentElement.scrollHeight;
      const top = window.scrollY;
      zones = [...main.querySelectorAll<HTMLElement>(AVOID), ...document.querySelectorAll<HTMLElement>("footer *")]
        .map((element) => element.getBoundingClientRect())
        .filter((rect) => rect.width > 0 && rect.height > 0)
        .map((rect) => ({
          left: rect.left - ZONE_PADDING,
          right: rect.right + ZONE_PADDING,
          top: rect.top + top - ZONE_PADDING,
          bottom: rect.bottom + top + ZONE_PADDING,
        }));
    };

    const blocked = (x: number, y: number) => zones.some((zone) => x > zone.left && x < zone.right && y > zone.top && y < zone.bottom);

    const spawn = () => {
      const count = finePointer && window.innerWidth >= 768 ? 40 : 15;
      const start = (main.getBoundingClientRect().top + window.scrollY) | 0;
      bugs.length = 0;
      for (let attempt = 0; bugs.length < count && attempt < count * 80; attempt += 1) {
        const x = 16 + random() * (pageWidth - 32);
        const y = start + 16 + random() * (pageHeight - start - 32);
        if (blocked(x, y) || bugs.some((bug) => Math.hypot(bug.x - x, bug.y - y) < 60)) continue;
        const speed = 6 + random() * 8;
        const direction = random() * Math.PI * 2;
        bugs.push({ x, y, vx: Math.cos(direction) * speed, vy: Math.sin(direction) * speed, size: 10 + random() * 3, found: false });
      }
      for (const index of saved?.found ?? []) if (bugs[index]) bugs[index].found = true;
      setTotal(bugs.length);
      setFound(bugs.filter((bug) => bug.found).length);
    };

    const remember = () => {
      try {
        sessionStorage.setItem(key, JSON.stringify({ seed, found: bugs.flatMap((bug, index) => (bug.found ? [index] : [])) }));
      } catch {
        // Storage blocked: the hunt still works for this page view.
      }
    };

    const step = (seconds: number) => {
      for (const bug of bugs) {
        if (bug.found) continue;
        const nx = bug.x + bug.vx * seconds;
        const ny = bug.y + bug.vy * seconds;
        if (nx < 12 || nx > pageWidth - 12 || blocked(nx, bug.y)) bug.vx *= -1;
        else bug.x = nx;
        if (ny < 12 || ny > pageHeight - 12 || blocked(bug.x, ny)) bug.vy *= -1;
        else bug.y = ny;
      }
    };

    const draw = () => {
      const top = window.scrollY;
      const height = window.innerHeight;
      const header = document.querySelector("header")?.getBoundingClientRect();
      const headerBottom = header && header.bottom > 0 ? header.bottom : 0;
      context.clearRect(0, 0, window.innerWidth, height);
      // Never under the header: a click there belongs to the header, so such a bug could not be caught.
      const visible = bugs.filter((bug) => bug.y > top + headerBottom + 12 && bug.y < top + height + 20);
      for (const bug of visible) drawBug(context, bug.x, bug.y - top, bug, bug.found ? colors.accent : colors.ink, bug.found ? 0.9 : 0.22);
      if (pointer.lens) {
        const { x, y } = pointer;
        context.save();
        context.beginPath();
        context.arc(x, y, LENS_RADIUS, 0, Math.PI * 2);
        context.clip();
        context.globalAlpha = 0.94;
        context.fillStyle = colors.paper;
        context.fillRect(x - LENS_RADIUS, y - LENS_RADIUS, LENS_RADIUS * 2, LENS_RADIUS * 2);
        context.translate(x, y);
        context.scale(LENS_ZOOM, LENS_ZOOM);
        context.translate(-x, -y);
        for (const bug of visible) drawBug(context, bug.x, bug.y - top, bug, bug.found ? colors.accent : colors.ink, 1);
        context.restore();
        context.save();
        context.strokeStyle = colors.ink;
        context.lineWidth = 1.6;
        context.beginPath();
        context.arc(x, y, LENS_RADIUS, 0, Math.PI * 2);
        context.stroke();
        context.lineWidth = 3;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(x + LENS_RADIUS * 0.72, y + LENS_RADIUS * 0.72);
        context.lineTo(x + LENS_RADIUS * 1.25, y + LENS_RADIUS * 1.25);
        context.stroke();
        context.restore();
      }
    };

    const loop = (now: number) => {
      step(Math.min((now - last) / 1000, 0.05));
      last = now;
      draw();
      frame = requestAnimationFrame(loop);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (!reduce && document.visibilityState === "visible") {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      } else draw();
    };

    const setLens = (on: boolean) => {
      if (pointer.lens === on) return;
      pointer.lens = on;
      if (on) html.dataset.lens = "on";
      else delete html.dataset.lens;
    };
    const onPointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      const target = event.target instanceof Element ? event.target : null;
      setLens(magnifier && event.pointerType === "mouse" && !!target && !target.closest(`${INTERACTIVE}, ${AVOID}`));
      if (reduce) draw();
    };
    const onLeave = () => {
      setLens(false);
      draw();
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(`${INTERACTIVE}, ${AVOID}`)) return;
      const x = event.clientX;
      const y = event.clientY + window.scrollY;
      let best: Bug | null = null;
      let distance = HIT_RADIUS;
      for (const bug of bugs) {
        if (bug.found) continue;
        const d = Math.hypot(bug.x - x, bug.y - y);
        if (d < distance) {
          best = bug;
          distance = d;
        }
      }
      if (!best) return;
      best.found = true;
      remember();
      draw();
      setFound((value) => value + 1);
    };
    // Text can move after the bugs are placed (fonts loading, content appearing). A bug
    // that ends up under text could be seen but not caught, so move it to a free spot.
    const relocateCovered = () => {
      for (const bug of bugs) {
        if (!blocked(bug.x, bug.y)) continue;
        for (let attempt = 0; attempt < 80; attempt += 1) {
          const x = 16 + random() * (pageWidth - 32);
          const y = bug.y + (random() - 0.5) * 600;
          if (y > 16 && y < pageHeight - 16 && !blocked(x, y)) {
            bug.x = x;
            bug.y = y;
            break;
          }
        }
      }
    };
    const onResize = () => {
      measure();
      relocateCovered();
      draw();
    };
    // When the page scrolls under a still mouse, check again what is under the lens,
    // so it never sits over text.
    const onScroll = () => {
      if (pointer.lens) {
        const under = document.elementFromPoint(pointer.x, pointer.y);
        if (!under || under.closest(`${INTERACTIVE}, ${AVOID}`)) setLens(false);
      }
      if (reduce) draw();
    };

    const readExtra = () => {
      const announced = (window as unknown as { hfExtraBugs?: { total: number; found: number } }).hfExtraBugs;
      if (announced) setExtra({ ...announced });
    };
    readExtra();
    window.addEventListener("hf:extra-bugs", readExtra);

    readColors();
    measure();
    spawn();
    sync();
    const theme = new MutationObserver(() => {
      readColors();
      draw();
    });
    theme.observe(html, { attributes: true, attributeFilter: ["data-theme"] });
    const layout = new ResizeObserver(onResize);
    layout.observe(main);
    void document.fonts?.ready.then(onResize);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("click", onClick);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      theme.disconnect();
      layout.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("click", onClick);
      window.removeEventListener("hf:extra-bugs", readExtra);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", sync);
      delete html.dataset.lens;
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} data-page-bugs="" aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 h-screen w-screen" />
      <p
        data-bug-counter=""
        aria-hidden="true"
        className="pointer-events-none fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-full border border-ink/15 bg-paper/95 px-3 py-1.5 font-mono text-xs text-ink-2 shadow-sm"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-accent">
          <ellipse cx="12" cy="14" rx="4.5" ry="6" />
          <circle cx="12" cy="6.5" r="2.3" />
          <path d="M7.5 11 4 9M7.4 15H3.5M16.5 11 20 9M16.6 15h3.9" />
        </svg>
        {total > 0 && found + extra.found >= total + extra.total
          ? `All ${total + extra.total} bugs found. Nice catch.`
          : `${found + extra.found} of ${total ? total + extra.total : "…"} bugs found`}
      </p>
    </>
  );
}

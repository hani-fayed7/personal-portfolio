"use client";

import { useEffect, useRef, useState } from "react";

// The home opening's small game. Faint bug particles drift behind the opening; with a
// mouse the cursor becomes a small magnifier that shows bugs enlarged and clear; clicking
// or tapping a bug marks it found, and the counter shows how many of all of them are found. Decorative only: hidden from screen readers, never on
// top of text or buttons, paused off screen or in a hidden tab, and still (no movement,
// no magnifier) with reduced motion.
//
// Performance: one requestAnimationFrame loop drawing on a canvas. The pointer position
// lives in a ref, so moving the mouse never re-renders React. React state changes only
// when a bug is found.

const LENS_RADIUS = 38;
const LENS_ZOOM = 2;
const ZONE_PADDING = 22;
const HIT_RADIUS = 22;

type Bug = { x: number; y: number; vx: number; vy: number; size: number; found: boolean };
type Zone = { left: number; top: number; right: number; bottom: number };
type Colors = { ink: string; accent: string; paper: string };

const random = (min: number, max: number) => min + Math.random() * (max - min);

function drawBug(context: CanvasRenderingContext2D, bug: Bug, color: string, alpha: number) {
  const angle = Math.atan2(bug.vy, bug.vx) + Math.PI / 2;
  const s = bug.size / 12;
  context.save();
  context.translate(bug.x, bug.y);
  context.rotate(angle);
  context.scale(s, s);
  context.globalAlpha = alpha;
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth = 1.4;
  context.lineCap = "round";
  // Body, head and six legs, drawn around (0, 0).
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

function inside(zone: Zone, x: number, y: number) {
  return x > zone.left && x < zone.right && y > zone.top && y < zone.bottom;
}

export default function BugGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [found, setFound] = useState(0);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !section || !context) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const magnifier = finePointer && !reduce;
    const count = finePointer && window.innerWidth >= 768 ? 25 : 10;
    if (magnifier) section.dataset.magnifier = "on";

    let width = 0;
    let height = 0;
    let zones: Zone[] = [];
    let colors: Colors = { ink: "#0a1220", accent: "#0068c9", paper: "#ffffff" };
    const pointer = { x: 0, y: 0, active: false };
    const bugs: Bug[] = [];
    let frame = 0;
    let last = performance.now();
    let onScreen = true;

    const readColors = () => {
      const style = getComputedStyle(document.documentElement);
      colors = {
        ink: style.getPropertyValue("--ink").trim() || colors.ink,
        accent: style.getPropertyValue("--accent").trim() || colors.accent,
        paper: style.getPropertyValue("--paper").trim() || colors.paper,
      };
    };

    const measure = () => {
      const box = section.getBoundingClientRect();
      width = box.width;
      height = box.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      zones = [...section.querySelectorAll<HTMLElement>("[data-check-target]")].map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          left: rect.left - box.left - ZONE_PADDING,
          top: rect.top - box.top - ZONE_PADDING,
          right: rect.right - box.left + ZONE_PADDING,
          bottom: rect.bottom - box.top + ZONE_PADDING,
        };
      });
    };

    const freeSpot = () => {
      for (let attempt = 0; attempt < 60; attempt += 1) {
        const x = random(16, width - 16);
        const y = random(16, height - 16);
        if (!zones.some((zone) => inside(zone, x, y)) && !bugs.some((bug) => Math.hypot(bug.x - x, bug.y - y) < 40)) {
          return { x, y };
        }
      }
      return { x: random(16, width - 16), y: height - 24 };
    };

    const spawn = () => {
      bugs.length = 0;
      for (let index = 0; index < count; index += 1) {
        const { x, y } = freeSpot();
        const speed = random(7, 15);
        const direction = random(0, Math.PI * 2);
        bugs.push({ x, y, vx: Math.cos(direction) * speed, vy: Math.sin(direction) * speed, size: random(10, 13), found: false });
      }
    };

    const step = (seconds: number) => {
      for (const bug of bugs) {
        if (bug.found) continue;
        bug.x += bug.vx * seconds;
        bug.y += bug.vy * seconds;
        if (bug.x < 12 || bug.x > width - 12) bug.vx *= -1;
        if (bug.y < 12 || bug.y > height - 12) bug.vy *= -1;
        bug.x = Math.min(Math.max(bug.x, 12), width - 12);
        bug.y = Math.min(Math.max(bug.y, 12), height - 12);
        // Keep out of text and buttons: step back out the shortest way and turn around.
        for (const zone of zones) {
          if (!inside(zone, bug.x, bug.y)) continue;
          const exits = [
            { distance: bug.x - zone.left, apply: () => ((bug.x = zone.left), (bug.vx = -Math.abs(bug.vx))) },
            { distance: zone.right - bug.x, apply: () => ((bug.x = zone.right), (bug.vx = Math.abs(bug.vx))) },
            { distance: bug.y - zone.top, apply: () => ((bug.y = zone.top), (bug.vy = -Math.abs(bug.vy))) },
            { distance: zone.bottom - bug.y, apply: () => ((bug.y = zone.bottom), (bug.vy = Math.abs(bug.vy))) },
          ];
          exits.sort((a, b) => a.distance - b.distance)[0].apply();
        }
      }
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      for (const bug of bugs) drawBug(context, bug, bug.found ? colors.accent : colors.ink, bug.found ? 0.9 : 0.2);
      if (magnifier && pointer.active) {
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
        for (const bug of bugs) drawBug(context, bug, bug.found ? colors.accent : colors.ink, 1);
        context.restore();
        context.save();
        context.strokeStyle = colors.ink;
        context.lineWidth = 2;
        context.beginPath();
        context.arc(x, y, LENS_RADIUS, 0, Math.PI * 2);
        context.stroke();
        context.lineWidth = 4;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(x + LENS_RADIUS * 0.72, y + LENS_RADIUS * 0.72);
        context.lineTo(x + LENS_RADIUS * 1.25, y + LENS_RADIUS * 1.25);
        context.stroke();
        context.restore();
      }
    };

    const loop = (now: number) => {
      const seconds = Math.min((now - last) / 1000, 0.05);
      last = now;
      step(seconds);
      draw();
      frame = requestAnimationFrame(loop);
    };

    const running = () => !reduce && onScreen && document.visibilityState === "visible";
    const sync = () => {
      cancelAnimationFrame(frame);
      if (running()) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      } else {
        draw();
      }
    };

    const overInteractive = (target: EventTarget | null) =>
      target instanceof Element && Boolean(target.closest("a, button, [data-check-target], input, textarea"));

    const onPointerMove = (event: PointerEvent) => {
      const box = section.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      pointer.active = event.pointerType === "mouse" && !overInteractive(event.target);
      if (!running()) draw();
    };
    const onPointerLeave = () => {
      pointer.active = false;
      if (!running()) draw();
    };

    const onClick = (event: MouseEvent) => {
      if (overInteractive(event.target)) return;
      const box = section.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      let best: Bug | null = null;
      let bestDistance = HIT_RADIUS;
      for (const bug of bugs) {
        if (bug.found) continue;
        const distance = Math.hypot(bug.x - x, bug.y - y);
        if (distance < bestDistance) {
          best = bug;
          bestDistance = distance;
        }
      }
      if (!best) return;
      best.found = true;
      draw();
      setFound((value) => value + 1);
    };

    const start = () => {
      readColors();
      measure();
      spawn();
      setTotal(bugs.length);
      sync();
    };

    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    visibility.observe(section);
    const resize = new ResizeObserver(() => {
      measure();
      for (const bug of bugs) {
        bug.x = Math.min(bug.x, width - 12);
        bug.y = Math.min(bug.y, height - 12);
      }
      draw();
    });
    const theme = new MutationObserver(() => {
      readColors();
      draw();
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    section.addEventListener("pointermove", onPointerMove, { passive: true });
    section.addEventListener("pointerleave", onPointerLeave);
    section.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", sync);

    let started = false;
    const begin = () => {
      if (started) return;
      started = true;
      start();
      resize.observe(section);
    };
    if (document.documentElement.dataset.openingDone === "true") begin();
    else window.addEventListener("hf:opening-done", begin, { once: true });

    return () => {
      cancelAnimationFrame(frame);
      visibility.disconnect();
      resize.disconnect();
      theme.disconnect();
      section.removeEventListener("pointermove", onPointerMove);
      section.removeEventListener("pointerleave", onPointerLeave);
      section.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("hf:opening-done", begin);
      delete section.dataset.magnifier;
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} data-bug-game="" aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 h-full w-full" />
      <p
        data-bug-counter=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-4 right-5 z-10 font-mono text-xs text-muted md:right-10"
      >
        {total > 0 && found >= total ? `All ${total} bugs found. Nice catch.` : `${found} of ${total || "…"} bugs found`}
      </p>
    </>
  );
}

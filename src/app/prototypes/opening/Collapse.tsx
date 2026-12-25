"use client";

import Matter from "matter-js";
import { animate } from "motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { Page, parts, place, reducedMotion, Runner, shift, useResults, visible, WindowDrawing, type Check, type Phase, type SiteText } from "./shared";

// Collapse: gravity won. A moment after the page appears one letter slips, then everything
// falls into a heap at the bottom. Outlines show where each piece belongs. A visitor can
// grab and throw the pieces, or drop one on its outline; the button sends them all home.

const away = (root: HTMLElement, prefix: string) => parts(root, prefix).filter((element) => !element.closest(".proto-ghost") && visible(element)).map((element) => shift(element));
/** Passes when every piece is back in its place; otherwise says how far the worst one is. */
const inPlace = (root: HTMLElement, prefix: string) => {
  const moved = away(root, prefix);
  if (!moved.length) return null;
  const worst = Math.max(...moved.map((item) => item.distance));
  const turned = Math.max(...moved.map((item) => Math.abs(item.deg)));
  return { ok: worst < 1.5 && turned < 1, got: worst < 1.5 ? `${Math.round(turned)}° off` : `${Math.round(worst)} px off` };
};
const missing = (root: HTMLElement, prefix: string, what: string) => {
  const moved = away(root, prefix);
  const out = moved.filter((item) => item.distance >= 1.5 || Math.abs(item.deg) >= 1).length;
  return moved.length ? { ok: out === 0, got: `${out} ${what} loose` } : null;
};

const checks: Check[] = [
  { id: "logo", label: "Logo is in the header", measure: (root) => inPlace(root, "logo") },
  { id: "menu", label: "Menu is in the header", measure: (root) => missing(root, "menu", "links") },
  { id: "role", label: "Job title is above the name", measure: (root) => inPlace(root, "role") },
  { id: "letter", label: "The name can be read", measure: (root) => missing(root, "letter", "letters") },
  { id: "word", label: "The intro makes sense", measure: (root) => missing(root, "word", "words") },
  { id: "button", label: "Buttons are level", measure: (root) => inPlace(root, "button-") },
  { id: "window", label: "Browser window stands up", measure: (root) => inPlace(root, "window") },
];

const PIECES = ["logo", "menu", "theme", "role", "letter", "word", "button-0", "button-1", "window"];
/** The order pieces go home: the frame of the page first, then the name, then the details. */
const ORDER = ["window", "logo", "menu", "theme", "letter", "role", "word", "button"];

const STEP_MS = 1000 / 120;

type Piece = {
  element: HTMLElement;
  id: string;
  home: { x: number; y: number };
  origin: { x: number; y: number };
  size: { width: number; height: number };
  x: number;
  y: number;
  angle: number;
  body: Matter.Body | null;
  flight: { stop: () => void } | null;
};

/** A letter's box is taller than the ink, so measure the ink: the heap then sits tight. */
function ink(element: HTMLElement) {
  const style = getComputedStyle(element);
  const context = document.createElement("canvas").getContext("2d")!;
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const box = context.measureText(element.textContent ?? "");
  const baseline = (element.offsetHeight - box.fontBoundingBoxAscent - box.fontBoundingBoxDescent) / 2 + box.fontBoundingBoxAscent;
  const top = baseline - box.actualBoundingBoxAscent;
  const height = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
  const left = -box.actualBoundingBoxLeft;
  const width = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
  return { origin: { x: left + width / 2, y: top + height / 2 }, size: { width, height } };
}

function createHeap(stage: HTMLElement, page: HTMLElement) {
  const engine = Matter.Engine.create({ enableSleeping: true, gravity: { x: 0, y: 1, scale: 0.0019 } });
  const pieces: Piece[] = PIECES.flatMap((prefix) => [...parts(stage, prefix)])
    .filter((element) => !element.closest(".proto-ghost") && !element.dataset.part!.endsWith("label") && visible(element))
    .map((element) => {
      const id = element.dataset.part!;
      const letter = id.startsWith("letter") ? ink(element) : null;
      const inset = id.startsWith("word") || id.startsWith("menu") || id === "role" ? 0.66 : 1;
      const size = letter?.size ?? { width: element.offsetWidth, height: element.offsetHeight * inset };
      const origin = letter?.origin ?? { x: element.offsetWidth / 2, y: element.offsetHeight / 2 };
      element.style.transformOrigin = `${origin.x}px ${origin.y}px`;
      return { element, id, home: { x: 0, y: 0 }, origin, size, x: 0, y: 0, angle: 0, body: null, flight: null };
    });
  let walls: Matter.Body[] = [];
  let timers: number[] = [];
  let frame = 0;
  let last = 0;
  let owed = 0;
  let held: { piece: Piece; grip: Matter.Constraint; moved: number; from: { x: number; y: number } } | null = null;

  const measure = () => {
    for (const piece of pieces) {
      const box = place(stage, piece.element);
      piece.home = { x: box.x + piece.origin.x, y: box.y + piece.origin.y };
    }
    Matter.Composite.remove(engine.world, walls);
    const { offsetWidth: width, offsetHeight: height } = stage;
    const solid = { isStatic: true, friction: 0.9 };
    walls = [
      Matter.Bodies.rectangle(width / 2, height + 100, width + 800, 200, solid),
      Matter.Bodies.rectangle(-100, height / 2, 200, height * 6, solid),
      Matter.Bodies.rectangle(width + 100, height / 2, 200, height * 6, solid),
    ];
    Matter.Composite.add(engine.world, walls);
  };
  const paint = (piece: Piece) => {
    const atHome = !piece.x && !piece.y && !piece.angle;
    piece.element.style.transform = atHome ? "" : `translate3d(${piece.x}px, ${piece.y}px, 0) rotate(${piece.angle}rad)`;
    piece.element.dataset.loose = atHome ? "" : "yes";
  };
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    // Equal steps only: the same fall on every screen, and uneven ones make the physics jump.
    owed = Math.min(owed + now - last, 64);
    last = now;
    for (; owed >= STEP_MS; owed -= STEP_MS) Matter.Engine.update(engine, STEP_MS);
    for (const piece of pieces) {
      if (!piece.body || piece.body.isSleeping) continue;
      piece.x = piece.body.position.x - piece.home.x;
      piece.y = piece.body.position.y - piece.home.y;
      piece.angle = piece.body.angle;
      paint(piece);
    }
  };
  const drop = (piece: Piece, spin = (Math.random() - 0.5) * 0.09) => {
    piece.flight?.stop();
    piece.flight = null;
    if (piece.body) return;
    piece.body = Matter.Bodies.rectangle(piece.home.x + piece.x, piece.home.y + piece.y, Math.max(piece.size.width, 8), Math.max(piece.size.height, 8), {
      angle: piece.angle,
      restitution: 0.22,
      friction: 0.55,
      frictionAir: 0.008,
      density: piece.id === "window" ? 0.0006 : 0.0012,
      chamfer: { radius: Math.min(6, piece.size.height / 4) },
    });
    Matter.Body.setAngularVelocity(piece.body, spin);
    Matter.Composite.add(engine.world, piece.body);
  };
  const lift = (piece: Piece) => {
    if (!piece.body) return;
    Matter.Composite.remove(engine.world, piece.body);
    piece.body = null;
    // What rested on this piece has to notice it has gone.
    for (const other of pieces) if (other.body) Matter.Sleeping.set(other.body, false);
  };
  const goHome = (piece: Piece, delay: number, instant: boolean) => {
    lift(piece);
    piece.flight?.stop();
    piece.flight = null;
    const from = { x: piece.x, y: piece.y, angle: Math.atan2(Math.sin(piece.angle), Math.cos(piece.angle)) };
    const set = (left: number) => {
      piece.x = from.x * left;
      piece.y = from.y * left;
      piece.angle = from.angle * left;
      paint(piece);
    };
    if (instant || (!from.x && !from.y && !from.angle)) return set(0);
    piece.flight = animate(1, 0, { type: "spring", duration: 0.85, bounce: 0.18, delay, onUpdate: set, onComplete: () => set(0) });
  };
  const stopTimers = () => {
    timers.forEach((timer) => window.clearTimeout(timer));
    timers = [];
  };
  const release = () => {
    if (!held) return;
    const { piece, grip } = held;
    Matter.Composite.remove(engine.world, grip);
    held = null;
    delete stage.dataset.holding;
    // Close enough to its outline: it clicks into place.
    if (Math.hypot(piece.x, piece.y) < 46) goHome(piece, 0, false);
  };

  const point = (event: PointerEvent) => {
    const box = stage.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const onDown = (event: PointerEvent) => {
    const element = (event.target as Element).closest<HTMLElement>("[data-loose=yes]");
    const piece = pieces.find((item) => item.element === element);
    if (!piece?.body || event.button !== 0) return;
    const at = point(event);
    Matter.Sleeping.set(piece.body, false);
    const grip = Matter.Constraint.create({
      pointA: at,
      bodyB: piece.body,
      pointB: Matter.Vector.sub(at, piece.body.position),
      stiffness: 0.16,
      damping: 0.12,
      length: 0,
    });
    Matter.Composite.add(engine.world, grip);
    held = { piece, grip, moved: 0, from: at };
    stage.dataset.holding = "yes";
  };
  const onMove = (event: PointerEvent) => {
    if (!held) return;
    const at = point(event);
    held.moved = Math.max(held.moved, Math.hypot(at.x - held.from.x, at.y - held.from.y));
    held.grip.pointA = at;
    if (held.piece.body) Matter.Sleeping.set(held.piece.body, false);
  };
  let dragged = false;
  const onUp = () => {
    dragged = !!held && held.moved > 6;
    release();
  };
  // A thrown link must not open; a plain click on a fallen link still works.
  const onClick = (event: MouseEvent) => {
    if (dragged) event.preventDefault();
    dragged = false;
  };
  stage.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  stage.addEventListener("click", onClick, true);
  const resizer = new ResizeObserver(measure);
  resizer.observe(page);
  measure();
  last = performance.now();
  frame = requestAnimationFrame(tick);

  return {
    /** One letter slips first; a beat later everything else gives way. */
    collapse(onDone: () => void) {
      stopTimers();
      measure();
      const first = pieces.find((piece) => piece.id === "letter-3") ?? pieces[0];
      drop(first, 0.05);
      for (const piece of pieces) {
        const spin = piece.id === "window" ? -0.035 : undefined;
        if (piece !== first) timers.push(window.setTimeout(() => drop(piece, spin), 620 + Math.random() * 260));
      }
      timers.push(window.setTimeout(onDone, 1000));
    },
    fix(prefix: string | null, instant = false) {
      stopTimers();
      release();
      const group = pieces.filter((piece) => prefix === null || piece.id.startsWith(prefix));
      const beat = (piece: Piece) => ORDER.findIndex((name) => piece.id.startsWith(name));
      group.sort((a, b) => beat(a) - beat(b));
      // Gaps shrink as the page comes together, so it reads as one wave.
      let delay = 0;
      group.forEach((piece, index) => {
        goHome(piece, delay, instant);
        delay += Math.max(0.012, 0.07 - index * 0.0026);
      });
    },
    destroy() {
      stopTimers();
      cancelAnimationFrame(frame);
      resizer.disconnect();
      pieces.forEach((piece) => piece.flight?.stop());
      stage.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("click", onClick, true);
      Matter.Engine.clear(engine);
    },
  };
}

export default function Collapse({ site }: { site: SiteText }) {
  const stage = useRef<HTMLElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const heap = useRef<ReturnType<typeof createHeap> | null>(null);
  const [step, setStep] = useState<"whole" | "broken" | "fixing">("whole");
  const [shown, setShown] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const results = useResults(stage, checks, true);

  const reported = checks.filter((check) => results[check.id]);
  const allOk = reported.length > 0 && reported.every((check) => results[check.id].ok);
  const phase: Phase =
    shown === 0 && !(allOk && (step === "fixing" || skipped)) ? "idle" : shown > 0 && shown < reported.length ? "running" : allOk ? "fixed" : step === "fixing" ? "fixing" : "tested";

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    void document.fonts.ready.then(() => {
      if (cancelled || !stage.current || !page.current) return;
      heap.current = createHeap(stage.current, page.current);
      if (reducedMotion()) {
        setSkipped(true);
        setShown(checks.length);
        return;
      }
      // Long enough to read the name before it falls.
      timer = window.setTimeout(() => heap.current?.collapse(() => setStep("broken")), 1100);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      heap.current?.destroy();
      heap.current = null;
    };
  }, []);

  useEffect(() => {
    if (shown === 0 || shown >= checks.length) return;
    const timer = window.setTimeout(() => setShown((value) => value + 1), 95);
    return () => window.clearTimeout(timer);
  }, [shown]);

  const fixAll = useCallback((instant: boolean) => {
    heap.current?.fix(null, instant);
    setStep("fixing");
    setShown(checks.length);
  }, []);

  // Someone who only scrolls gets a page that repairs itself on the way.
  useEffect(() => {
    if (phase === "fixed" || phase === "fixing" || step === "whole") return;
    const onScroll = () => {
      if (window.scrollY > window.innerHeight * 0.3) fixAll(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [phase, step, fixAll]);

  const press = () => {
    if (phase === "idle") setShown(1);
    else if (phase === "tested") fixAll(false);
    else if (phase === "fixing") fixAll(true);
    else if (phase === "fixed") {
      setShown(0);
      setSkipped(false);
      setStep("whole");
      heap.current?.collapse(() => setStep("broken"));
    }
  };

  return (
    <section ref={stage} aria-label="Opening" className="proto-stage proto-collapse border-b border-ink/25" data-broken={allOk ? undefined : "yes"}>
      <div className="proto-window-ghost" aria-hidden="true" />
      <Runner
        phase={phase}
        checks={reported.length ? reported : checks}
        results={results}
        shown={shown}
        onPress={press}
        onSkip={() => fixAll(true)}
        onFixOne={(id) => heap.current?.fix(id === "button" ? "button-" : id)}
        hint="Or drag the pieces back yourself."
        className="proto-card"
      />
      <div className="relative">
        <Page site={site} ghost />
        <Page site={site} innerRef={page} />
      </div>
      <div data-part="window" className="proto-window text-accent">
        <WindowDrawing className="block h-auto w-full" />
      </div>
    </section>
  );
}


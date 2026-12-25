import { createLens, type Lens } from "./lens";

// The original site's mouse pointer: a small magnifier that enlarges what is under it, and turns
// into the border of anything that can be pressed. Same sizes and timing as
// src/components/site/PageBugHunt.tsx; new here is that it also enlarges the 3D scene.

const RADIUS = 13;
const ZOOM = 1.8;
const PADDING = 4;
const PRESSABLE = "a, button, select, summary, label, [role=button]";
const TEXT_FIELD = "input, textarea";

export type Magnifier = { draw: (scene: HTMLCanvasElement | null) => void; destroy: () => void };

export function createMagnifier(): Magnifier | null {
  if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const html = document.documentElement;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.pageBugs = "";
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100vw", height: "100vh", margin: "0", padding: "0", border: "0", background: "transparent", pointerEvents: "none", zIndex: "2147483646" });
  document.body.append(canvas);
  const context = canvas.getContext("2d")!;
  const pointer = { x: 0, y: 0, on: false };
  const wrap = { element: null as HTMLElement | null, morph: 0, x: 0, y: 0, w: 0, h: 0, r: 0 };
  let lens: Lens | null = null;
  let colors = { ink: "", accent: "", paper: "" };
  const readColors = () => {
    const style = getComputedStyle(html);
    colors = { ink: style.getPropertyValue("--ink").trim(), accent: style.getPropertyValue("--accent").trim(), paper: style.getPropertyValue("--paper").trim() };
  };
  const measure = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  // Kept in the browser's top layer, above an open project.
  const raise = (element: HTMLElement | undefined) => {
    if (!element?.showPopover) return;
    if (!element.popover) element.popover = "manual";
    if (element.matches(":popover-open")) element.hidePopover();
    element.showPopover();
  };
  const raiseAll = () => {
    raise(lens?.element);
    raise(canvas);
  };
  const popups = new MutationObserver((records) => {
    if (records.some((record) => record.target instanceof HTMLDialogElement && record.target.open)) raiseAll();
  });
  popups.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
  const theme = new MutationObserver(readColors);
  theme.observe(html, { attributes: true, attributeFilter: ["data-theme"] });

  const hover = (target: Element | null) => {
    const pressable = target?.closest<HTMLElement>(PRESSABLE) ?? null;
    if (pressable === wrap.element) return;
    wrap.element = pressable;
    if (pressable) wrap.r = (parseFloat(getComputedStyle(pressable).borderTopLeftRadius) || 0) + PADDING;
  };
  const setOn = (on: boolean) => {
    pointer.on = on;
    if (on) html.dataset.lens = "on";
    else delete html.dataset.lens;
  };
  const onMove = (event: PointerEvent) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    const target = event.target instanceof Element ? event.target : null;
    setOn(event.pointerType === "mouse" && !!target && !target.closest(TEXT_FIELD));
    hover(target);
  };
  const onLeave = () => setOn(false);
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);
  window.addEventListener("resize", measure);
  readColors();
  measure();
  raiseAll();
  let checked = 0;

  return {
    draw(scene) {
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (!pointer.on) return lens?.hide();
      const { x, y } = pointer;
      // Things move under a still mouse here, so look again now and then.
      const now = performance.now();
      if (now - checked > 90) {
        checked = now;
        hover(document.elementFromPoint(x, y));
      }
      const live = wrap.element?.isConnected ? wrap.element : null;
      if (live) {
        const box = live.getBoundingClientRect();
        wrap.x = box.left - PADDING;
        wrap.y = box.top - PADDING;
        wrap.w = box.width + PADDING * 2;
        wrap.h = box.height + PADDING * 2;
      }
      const goal = live ? 1 : 0;
      wrap.morph += (goal - wrap.morph) * 0.28;
      if (Math.abs(goal - wrap.morph) < 0.01) wrap.morph = goal;
      const t = wrap.morph;
      const mix = (from: number, to: number) => from + (to - from) * t;
      const w = mix(RADIUS * 2, wrap.w);
      const h = mix(RADIUS * 2, wrap.h);
      if (t < 0.5) {
        if (!lens) {
          lens = createLens(RADIUS, ZOOM, 2147483645);
          raiseAll();
        }
        lens.show(x, y, 1 - t * 2);
        if (scene) lens.paint(scene, x, y);
      } else lens?.hide();
      context.beginPath();
      context.roundRect(mix(x - RADIUS, wrap.x), mix(y - RADIUS, wrap.y), w, h, Math.min(mix(RADIUS, wrap.r), w / 2, h / 2));
      if (t > 0.5) {
        context.strokeStyle = colors.paper;
        context.lineWidth = 4;
        context.stroke();
      }
      context.strokeStyle = t > 0.5 ? colors.accent : colors.ink;
      context.lineWidth = 1.6;
      context.stroke();
      if (t < 1) {
        context.save();
        context.globalAlpha = 1 - t;
        context.lineWidth = 2;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(x + RADIUS * 0.72, y + RADIUS * 0.72);
        context.lineTo(x + RADIUS * 1.3, y + RADIUS * 1.3);
        context.stroke();
        context.restore();
      }
    },
    destroy() {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", measure);
      popups.disconnect();
      theme.disconnect();
      delete html.dataset.lens;
      lens?.destroy();
      canvas.remove();
    },
  };
}

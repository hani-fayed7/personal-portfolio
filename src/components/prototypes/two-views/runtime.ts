import type { FontData } from "three/examples/jsm/loaders/FontLoader.js";
import { drawOverScene, startMagnifier } from "@/components/site/magnifier-pointer";
import { makeGrid } from "./grid";
import { BEATS, clamp, mix, smooth, type Colours, type Glass, type Look, type Pointer, type Portrait, type Pose, type Stage, type Tone, type View } from "./types";

// The prototype's loop: one frame at a time it follows the scroll (eased, so nothing jumps),
// draws the background grid and the 3D, and places the few things that move with them.
// The visitor's scroll is never taken over.

export type Live = { view: View; look: Look; tone: Tone; version: number };
/** The heavy letters' width, as the font counts it: narrow at rest, wide under the pointer. */
const NARROW = 78;
const BROAD = 125;
type Caption = { element: HTMLElement; from: number; to: number; shown: number };
/** What the page is told: the user view reached its end, or the bug's life reached "closed". */
export type Hooks = { enterTester: () => void; closed: () => void };

export function startRuntime(root: HTMLElement, name: string, live: { current: Live }, hooks: Hooks): () => void {
  const html = document.documentElement;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pointer: Pointer = { x: -1000, y: -1000, on: false };
  const gridCanvas = root.querySelector<HTMLCanvasElement>(".tv-grid");
  const grid = gridCanvas ? makeGrid(gridCanvas) : null;
  const stopMagnifier = startMagnifier();
  let stage: Stage | null = null;
  let stopped = false;
  let frame = 0;
  let seen = -1;
  let last = performance.now() / 1000;
  let scroll = window.scrollY;
  let progress = 0;
  let ending = 0;
  let entered = false;
  let glass: Glass | null = null;
  /** How much taller than the screen the page behind the magnifier is. */
  let overflow = 0;
  let colours: Colours = { paper: "#ffffff", ink: "#0b0b0c", accent: "#0068c9", grid: "#ececef" };
  /** In the still version each of the mascot's windows is drawn a few times, then left alone. */
  let stillDrawn = new WeakMap<HTMLCanvasElement, number>();
  /** The mascot's walk in its small windows: it steps as the page scrolls. */
  const walk = { phase: 0, stride: 0, facing: 0, way: 1 };

  let track: HTMLElement | null = null;
  let host: HTMLElement | null = null;
  let mount: HTMLElement | null = null;
  let xray: HTMLElement | null = null;
  let inner: HTMLElement | null = null;
  let end: HTMLElement | null = null;
  let captions: Caption[] = [];
  let portraits: HTMLCanvasElement[] = [];
  let bends: { element: HTMLElement; by: number; x: number; y: number }[] = [];
  let drifts: { element: HTMLElement; by: number; set: string }[] = [];
  let pars: { element: HTMLElement; by: number; y: number }[] = [];
  let lifts: { element: HTMLElement; by: number }[] = [];
  let stretches: { element: HTMLElement; wide: number; x: number; y: number }[] = [];
  let meter: HTMLElement | null = null;
  /** Stretches of the tester view with their own progress, written to them as --p (0 to 1):
      "pin" while the stretch is held on screen, "pass" while it crosses the screen. */
  let progs: { element: HTMLElement; pin: boolean; p: number }[] = [];
  const keptProgress = new WeakMap<HTMLElement, number>();
  /** The steps after the opening, and the rail that names the current one. */
  let acts: { element: HTMLElement; n: string }[] = [];
  let rail: HTMLElement[] = [];
  let railStep = "";
  const written = new WeakMap<HTMLElement, Record<string, string>>();
  /** Sets a style value only when it changed, so the page is not touched for nothing. */
  const put = (element: HTMLElement, key: string, value: string) => {
    let memo = written.get(element);
    if (!memo) written.set(element, (memo = {}));
    if (memo[key] === value) return;
    memo[key] = value;
    element.style.setProperty(key, value);
  };

  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        reveal.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -12% 0px" },
  );
  // The inspect step shows each box's real size.
  const sizes = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const box = entry.target.getBoundingClientRect();
      (entry.target as HTMLElement).dataset.size = `${Math.round(box.width)} × ${Math.round(box.height)}`;
    }
    sizeCanvases();
  });

  const readColours = (): Colours => {
    const style = getComputedStyle(html);
    const read = (key: string, fallback: string) => style.getPropertyValue(key).trim() || fallback;
    return { paper: read("--paper", "#ffffff"), ink: read("--ink", "#0b0b0c"), accent: read("--accent", "#0068c9"), grid: read("--grid", "#ececef") };
  };
  const sizeCanvases = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    for (const canvas of portraits) {
      const w = Math.round(canvas.clientWidth * ratio);
      const h = Math.round(canvas.clientHeight * ratio);
      if (w && h && (canvas.width !== w || canvas.height !== h)) {
        canvas.width = w;
        canvas.height = h;
      }
    }
    stillDrawn = new WeakMap();
    // The walls of cells are toned like a chessboard, whatever number of columns fits the screen.
    for (const wall of root.querySelectorAll<HTMLElement>(".tv-wall")) {
      const columns = Math.max(1, getComputedStyle(wall).gridTemplateColumns.split(" ").length);
      [...wall.children].forEach((cell, index) => ((cell as HTMLElement).dataset.tone = String((Math.floor(index / columns) + (index % columns)) % 3)));
    }
    overflow = inner && host ? Math.max(0, inner.scrollHeight - host.clientHeight) : 0;
    if (track) put(track, "--extra", `${overflow}px`);
  };
  /** Finds this view's parts again: React swaps them when the view changes. */
  const collect = () => {
    const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector);
    const all = <T extends HTMLElement>(selector: string) => [...root.querySelectorAll<T>(selector)];
    const before = { track, end };
    track = find(".tv-track");
    host = find(".tv-stage");
    mount = find(".tv-canvas");
    xray = find(".tv-xray");
    inner = find(".tv-xray-inner");
    end = find(".tv-end");
    captions = all("[data-show]").map((element) => {
      const [from, to] = (element.dataset.show ?? "0,1").split(",").map(Number);
      return { element, from, to, shown: -1 };
    });
    portraits = all<HTMLCanvasElement>("canvas[data-portrait]");
    bends = all("[data-bend]").map((element) => ({ element, by: Number(element.dataset.bend) || 0.1, x: 0, y: 0 }));
    drifts = all("[data-drift]").map((element) => ({ element, by: Number(element.dataset.drift) || 0, set: "" }));
    pars = all("[data-par]").map((element) => ({ element, by: Number(element.dataset.par) || 0, y: 0 }));
    lifts = all("[data-lift]").map((element) => ({ element, by: Number(element.dataset.lift) || 0 }));
    stretches = all("[data-stretch]").map((element) => ({ element, wide: NARROW, x: 0, y: 0 }));
    meter = find(".tv-meter");
    progs = all("[data-prog]").map((element) => ({ element, pin: element.dataset.prog === "pin", p: keptProgress.get(element) ?? 0 }));
    acts = all("[data-act]").map((element) => ({ element, n: element.dataset.act ?? "" }));
    rail = all(".tv-rail li");
    railStep = "";
    reveal.disconnect();
    all("[data-reveal]:not(.is-in)").forEach((element) => reveal.observe(element));
    sizes.disconnect();
    all("[data-measure]").forEach((element) => sizes.observe(element));
    if (stage && mount && stage.canvas.parentElement !== mount) mount.append(stage.canvas);
    sizeCanvases();
    // A change that keeps the same view on screen (the tone, say) must not restart its scroll.
    if (track !== before.track) {
      progress = 0;
      glass = null;
    }
    if (end !== before.end) {
      ending = 0;
      entered = false;
      put(root, "--walk", "0");
      put(root, "--hole", "0");
    }
  };
  const applyLook = (look: Look) => {
    colours = readColours();
    grid?.setColour(colours.grid);
    stage?.setLook(look, colours);
  };

  const onMove = (event: PointerEvent) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.on = event.pointerType === "mouse" && !still;
  };
  const onLeave = () => (pointer.on = false);
  const onResize = () => {
    grid?.measure();
    sizeCanvases();
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);
  window.addEventListener("resize", onResize);
  grid?.measure();
  root.dataset.live = "";
  if (still) root.dataset.still = "";

  // The 3D is downloaded after the page. Without it (no WebGL, a failed download) the page
  // shows its still version.
  void Promise.all([import("./stage"), import("./archivo-black-shapes.json")])
    .then(([module, font]) => {
      if (stopped) return;
      stage = module.makeStage(name, font.default as unknown as FontData);
      stage.setLook(live.current.look, colours);
      if (mount) mount.append(stage.canvas);
      root.dataset.stage = "on";
    })
    .catch(() => {
      root.dataset.still = "";
      root.dataset.stage = "off";
    });

  const inView = (element: Element) => {
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.bottom > 0 && box.top < window.innerHeight;
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const time = now / 1000;
    const dt = Math.min(0.05, Math.max(0.001, time - last));
    last = time;
    const settings = live.current;
    if (settings.version !== seen) {
      seen = settings.version;
      collect();
      applyLook(settings.look);
    }
    const ease = (rate: number) => 1 - Math.exp(-dt * rate);
    scroll = Math.abs(window.scrollY - scroll) < 0.1 ? window.scrollY : mix(scroll, window.scrollY, ease(10));
    const lag = scroll - window.scrollY;
    const tall = window.innerHeight;
    const isStill = root.hasAttribute("data-still");
    // The mascot's walk: a step for every stretch of scroll, facing the way the page moves,
    // and turning back to the visitor when the scroll rests.
    const pace = clamp(Math.abs(lag) / 16);
    if (Math.abs(lag) > 1) walk.way = lag < 0 ? 1 : -1;
    walk.stride = mix(walk.stride, pace, ease(9));
    walk.facing = mix(walk.facing, pace > 0.08 ? walk.way : 0, ease(6));
    walk.phase = scroll * 0.022;
    // The flat grid steps aside while the 3D floor, which has its own, is on screen.
    const floorShows = settings.view === "tester" && !!track && !root.hasAttribute("data-still") && track.getBoundingClientRect().bottom > tall * 0.4;
    if (gridCanvas) put(gridCanvas, "opacity", floorShows ? "0" : "1");
    if (!floorShows) grid?.draw(pointer, scroll, time, still);
    // A small readout of where the pointer is and how far the page is scrolled.
    if (meter) {
      const most = Math.max(1, document.documentElement.scrollHeight - tall);
      put(meter, "--mx", String(Math.max(0, Math.round(pointer.x))));
      put(meter, "--my", String(Math.max(0, Math.round(pointer.y))));
      put(meter, "--ms", String(Math.round(clamp(window.scrollY / most) * 100)));
    }

    // Things that move at their own pace as the page scrolls: slower or faster than the page.
    if (!still) {
      // The opening's blocks part as the page starts to scroll: at rest they sit where they were laid out.
      if (scroll < tall * 2.5) for (const lift of lifts) put(lift.element, "translate", `0 ${(-scroll * lift.by).toFixed(1)}px`);
      for (const par of pars) {
        const box = par.element.getBoundingClientRect();
        if (box.bottom - par.y < -300 || box.top - par.y > tall + 300) continue;
        const goal = (box.top - par.y + box.height / 2 - tall / 2) * -par.by;
        par.y = Math.abs(goal - par.y) < 0.05 ? goal : mix(par.y, goal, ease(9));
        put(par.element, "translate", `0 ${par.y.toFixed(1)}px`);
      }
    }
    // The heavy letters grow wider under the pointer and settle back after it.
    if (stretches.length && inView(stretches[0].element.parentElement ?? stretches[0].element)) {
      if (pointer.on) {
        for (const stretch of stretches) {
          const box = stretch.element.getBoundingClientRect();
          stretch.x = box.left + box.width / 2;
          stretch.y = box.top + box.height / 2;
        }
      }
      for (const stretch of stretches) {
        const dx = stretch.x - pointer.x;
        const dy = (stretch.y - pointer.y) * 0.7;
        const goal = pointer.on ? mix(NARROW, BROAD, Math.exp(-(dx * dx + dy * dy) / (150 * 150))) : NARROW;
        stretch.wide = Math.abs(goal - stretch.wide) < 0.15 ? goal : mix(stretch.wide, goal, ease(8));
        put(stretch.element, "font-variation-settings", `"wdth" ${stretch.wide.toFixed(1)}`);
      }
    }

    // Things that drift: they trail the scroll a little, each at its own rate.
    for (const drift of drifts) {
      const box = drift.element.getBoundingClientRect();
      if (box.bottom < -200 || box.top > tall + 200) continue;
      const value = `0 ${(-lag * drift.by).toFixed(1)}px`;
      if (value !== drift.set) drift.element.style.translate = drift.set = value;
    }
    // Things that bend away from the pointer, like the grid behind them.
    for (const bend of bends) {
      let x = 0;
      let y = 0;
      if (pointer.on) {
        const box = bend.element.getBoundingClientRect();
        const dx = box.left - bend.x + box.width / 2 - pointer.x;
        const dy = box.top - bend.y + box.height / 2 - pointer.y;
        const push = bend.by * Math.exp(-(dx * dx + dy * dy) / (190 * 190));
        x = dx * push;
        y = dy * push;
      }
      bend.x = Math.abs(x - bend.x) < 0.05 ? x : mix(bend.x, x, ease(12));
      bend.y = Math.abs(y - bend.y) < 0.05 ? y : mix(bend.y, y, ease(12));
      put(bend.element, "translate", `${bend.x.toFixed(1)}px ${bend.y.toFixed(1)}px`);
    }

    const shown: Portrait[] = [];
    let scene: { progress: number; host: HTMLElement } | null = null;
    if (settings.view === "tester" && track && host && !root.hasAttribute("data-still")) {
      const box = track.getBoundingClientRect();
      // A page taller than the screen adds its extra height to the scroll, and then moves up
      // exactly as far as the visitor scrolls.
      const span = Math.max(1, box.height - tall - overflow);
      const raw = clamp(-box.top / span);
      progress = Math.abs(raw - progress) < 0.0004 ? raw : mix(progress, raw, ease(6));
      if (inner) put(inner, "transform", `translateY(${(-clamp(-box.top - span, 0, overflow)).toFixed(1)}px)`);
      const covered = progress >= BEATS.open[1];
      if (box.bottom > 0 && box.top < tall && !covered) scene = { progress, host };
      for (const caption of captions) {
        const on = (caption.from <= 0 ? 1 : smooth(caption.from - 0.02, caption.from + 0.01, progress)) * (1 - smooth(caption.to - 0.01, caption.to + 0.02, progress));
        if (Math.abs(on - caption.shown) < 0.004) continue;
        caption.shown = on;
        put(caption.element, "opacity", on.toFixed(3));
        put(caption.element, "transform", `translateY(${((1 - on) * 14).toFixed(1)}px)`);
        put(caption.element, "visibility", on < 0.01 ? "hidden" : "visible");
      }
    }
    if (settings.view === "tester") {
      // The later steps: each stretch gets its own progress, eased like the rest.
      if (!isStill) {
        for (const prog of progs) {
          const box = prog.element.getBoundingClientRect();
          if (box.bottom < -tall || box.top > tall * 2) continue;
          const raw = prog.pin ? clamp(-box.top / Math.max(1, box.height - tall)) : clamp((tall - box.top) / (box.height + tall));
          prog.p = Math.abs(raw - prog.p) < 0.0004 ? raw : mix(prog.p, raw, ease(7));
          keptProgress.set(prog.element, prog.p);
          put(prog.element, "--p", prog.p.toFixed(4));
        }
      }
      // Which step of the bug's life is on screen.
      let step = "1";
      if (isStill ? !!xray && xray.getBoundingClientRect().top < tall * 0.6 : progress >= BEATS.raise[0]) step = "2";
      for (const act of acts) if (act.element.getBoundingClientRect().top < tall * 0.6) step = act.n;
      if (root.dataset.step !== step) root.dataset.step = step;
      if (step !== railStep) {
        railStep = step;
        for (const item of rail) {
          const n = Number(item.dataset.n);
          item.classList.toggle("is-now", n === Number(step));
          item.classList.toggle("is-done", n < Number(step));
        }
        if (step === String(rail.length || 8)) hooks.closed();
      }
    } else if (root.dataset.step) delete root.dataset.step;
    if (settings.view === "user" && end) {
      const box = end.getBoundingClientRect();
      const raw = clamp(-box.top / Math.max(1, box.height - tall));
      ending = Math.abs(raw - ending) < 0.0004 ? raw : mix(ending, raw, ease(7));
      put(root, "--walk", smooth(0.06, 0.52, ending).toFixed(4));
      put(root, "--hole", Math.pow(smooth(0.5, 0.97, ending), 1.6).toFixed(4));
      // The twist: at the very end the screen is all dark, and the tester view takes over.
      if (!entered && raw > 0.985 && ending > 0.965 && !still) {
        entered = true;
        hooks.enterTester();
        return;
      }
    }
    for (const canvas of portraits) {
      if (!stage || !canvas.width || !inView(canvas)) continue;
      const pose = (canvas.dataset.portrait ?? "hello") as Pose;
      // The window inside the magnified page stays empty until the magnifier is raised.
      if (xray?.contains(canvas) && !isStill && progress < BEATS.raise[0]) continue;
      if (isStill) {
        const times = stillDrawn.get(canvas) ?? 0;
        if (times >= 3) continue;
        stillDrawn.set(canvas, times + 1);
      }
      shown.push({ target: canvas, pose, walk: pose === "walk" ? walk : undefined });
    }

    if (stage && (scene || shown.length)) glass = stage.frame({ time: still ? 1.2 : time, tone: settings.tone, pointer, scene, portraits: shown }) ?? (scene ? null : glass);

    // The magnifier's glass opens into the next page.
    if (settings.view === "tester" && host && xray && !root.hasAttribute("data-still")) {
      const box = host.getBoundingClientRect();
      const opening = Math.pow(smooth(BEATS.open[0], BEATS.open[1], progress), 1.7);
      const centre = glass ?? { x: box.width / 2, y: box.height / 2, r: 0 };
      const cover = Math.hypot(Math.max(centre.x, box.width - centre.x), Math.max(centre.y, box.height - centre.y)) + 12;
      const through = smooth(BEATS.raise[0] + 0.05, BEATS.raise[1], progress);
      const radius = progress >= BEATS.open[1] ? cover : mix(centre.r * 0.94 * through, cover, opening);
      put(host, "--lx", `${centre.x.toFixed(1)}px`);
      put(host, "--ly", `${centre.y.toFixed(1)}px`);
      put(host, "--lr", `${radius.toFixed(1)}px`);
      put(host, "--ring", (through * (1 - smooth(0.6, 1, opening))).toFixed(3));
      const open = progress >= BEATS.open[1] ? "open" : radius < 1 ? "shut" : "part";
      if (xray.dataset.state !== open) xray.dataset.state = open;
    }

    // The pointer's lens copies the 3D picture while it can still be read.
    if (stage && scene) drawOverScene(stage.canvas);
    else {
      const under = shown.find(({ target }) => {
        const box = target.getBoundingClientRect();
        return pointer.x >= box.left && pointer.x <= box.right && pointer.y >= box.top && pointer.y <= box.bottom;
      });
      if (under) drawOverScene(under.target);
    }
  };
  frame = requestAnimationFrame(tick);

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("resize", onResize);
    reveal.disconnect();
    sizes.disconnect();
    stage?.dispose();
    stopMagnifier();
    delete root.dataset.live;
    delete root.dataset.still;
    delete root.dataset.stage;
    delete root.dataset.step;
    root.style.removeProperty("--walk");
    root.style.removeProperty("--hole");
  };
}


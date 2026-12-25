"use client";

import { animate } from "motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { Page, part, place, reducedMotion, Runner, shift, useResults, visible, type Check, type Phase, type Result, type SiteText } from "./shared";

// Inspector: nothing has fallen; eight things are slightly wrong, the kind only a tester
// sees. Scrolling (or the button) tips the page back into 3D, its layers lift off the
// design underneath, red rulers measure each mistake, and one after another they are
// corrected with the numbers counting to the right value. Then the page lies flat again.

type Line = { x1: number; y1: number; x2: number; y2: number; text: string };
type Fault = Check & {
  /** Puts the mistake in: `left` is 1 when fully wrong, 0 when right. */
  apply: (root: HTMLElement, left: number, depth: number) => void;
  ruler: (root: HTMLElement) => Line | null;
};

/** Where an element is on the sheet now, including any mistake moving it. */
const now = (root: HTMLElement, name: string) => {
  const element = part(root, name);
  if (!visible(element)) return null;
  const box = place(root, element);
  const moved = shift(element);
  return { left: box.x + moved.x, top: box.y + moved.y, right: box.x + moved.x + box.width, bottom: box.y + moved.y + box.height, width: box.width, height: box.height, deg: moved.deg };
};
const move = (root: HTMLElement, name: string, x: number, y: number, z: number, deg = 0) => {
  const element = part(root, name);
  if (element) element.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotate(${deg}deg)`;
};
// Layout positions are whole pixels, so equal gaps can read one pixel apart.
const near = (got: number, want: number) => Math.abs(got - want) < 1.1;
const px = (got: number, want: number) => (near(got, want) ? `${Math.round(want)} px` : `${Math.round(got)} px, expected ${Math.round(want)}`);
const result = (got: number, want: number, unit = " px"): Result => ({ ok: near(got, want), got: `${Math.round(got)}${unit}` });
/** The design's own values, read from the outlines underneath, never typed in here. */
const design = (root: HTMLElement) => root.querySelector<HTMLElement>(".proto-ghost")!;
const live = (root: HTMLElement) => root.querySelector<HTMLElement>(".proto-page")!;

const gap = (root: HTMLElement, a: string, b: string, axis: "x" | "y") => {
  const first = now(root, a);
  const second = now(root, b);
  if (!first || !second) return null;
  return axis === "x" ? second.left - first.right : second.top - first.bottom;
};

const faults: Fault[] = [
  {
    id: "logo",
    label: "Logo lines up with the menu",
    apply: (root, left, depth) => move(live(root), "logo", 0, 9 * left, 34 * depth),
    measure: (root) => {
      const logo = now(live(root), "logo");
      const other = now(live(root), "menu-0") ?? now(live(root), "theme");
      return logo && other ? result(Math.abs((logo.top + logo.bottom - other.top - other.bottom) / 2), 0, " px low") : null;
    },
    ruler: (root) => {
      const logo = now(live(root), "logo");
      const other = now(live(root), "menu-0") ?? now(live(root), "theme");
      if (!logo || !other) return null;
      const want = (other.top + other.bottom) / 2;
      const got = (logo.top + logo.bottom) / 2;
      return { x1: logo.right + 12, y1: want, x2: logo.right + 12, y2: got, text: near(got, want) ? "Level" : `${Math.round(got - want)} px too low` };
    },
  },
  {
    id: "menu",
    label: "Menu gaps are even",
    apply: (root, left, depth) => {
      for (const index of [0, 1, 2, 3]) move(live(root), `menu-${index}`, index === 2 ? 15 * left : 0, 0, 34 * depth);
      move(live(root), "theme", 0, 0, 34 * depth);
    },
    measure: (root) => {
      const got = gap(live(root), "menu-1", "menu-2", "x");
      const want = gap(live(root), "menu-0", "menu-1", "x");
      return got === null || want === null ? null : result(got, want);
    },
    ruler: (root) => {
      const one = now(live(root), "menu-1");
      const two = now(live(root), "menu-2");
      const want = gap(live(root), "menu-0", "menu-1", "x");
      if (!one || !two || want === null) return null;
      return { x1: one.right, y1: one.bottom + 1, x2: two.left, y2: one.bottom + 1, text: px(two.left - one.right, want) };
    },
  },
  {
    id: "role",
    label: "Job title has room below it",
    apply: (root, left, depth) => move(live(root), "role", 0, 17 * left, 50 * depth),
    measure: (root) => {
      const got = gap(live(root), "role", "line-0", "y");
      const want = gap(design(root), "role", "line-0", "y");
      return got === null || want === null ? null : result(got, want);
    },
    ruler: (root) => {
      const role = now(live(root), "role");
      const line = now(live(root), "line-0");
      const want = gap(design(root), "role", "line-0", "y");
      if (!role || !line || want === null) return null;
      return { x1: role.right + 14, y1: role.bottom, x2: role.right + 14, y2: line.top, text: px(line.top - role.bottom, want) };
    },
  },
  {
    id: "level",
    label: "First name is level",
    apply: (root, left, depth) => move(live(root), "line-0", 0, 0, 62 * depth, 2.4 * left),
    measure: (root) => {
      const line = now(live(root), "line-0");
      return line ? { ok: Math.abs(line.deg) < 0.05, got: `${line.deg.toFixed(1)}°` } : null;
    },
    ruler: (root) => {
      const line = now(live(root), "line-0");
      if (!line) return null;
      return { x1: line.right + 10, y1: line.top + line.height * 0.52, x2: line.right + 74, y2: line.top + line.height * 0.52, text: Math.abs(line.deg) < 0.05 ? "Level" : `${line.deg.toFixed(1)}° off` };
    },
  },
  {
    id: "edge",
    label: "Both names share a left edge",
    apply: (root, left, depth) => move(live(root), "line-1", 34 * left, 0, 62 * depth),
    measure: (root) => {
      const one = place(live(root), part(live(root), "line-0")!);
      const two = now(live(root), "line-1");
      return two ? result(two.left - one.x, 0, " px in") : null;
    },
    ruler: (root) => {
      const one = place(live(root), part(live(root), "line-0")!);
      const two = now(live(root), "line-1");
      if (!two) return null;
      const y = two.top + two.height * 0.9;
      return { x1: one.x, y1: y, x2: Math.max(two.left, one.x + 1), y2: y, text: near(two.left, one.x) ? "Lined up" : `${Math.round(two.left - one.x)} px too far in` };
    },
  },
  {
    id: "space",
    label: "Buttons have room above them",
    apply: (root, left, depth) => {
      const buttons = part(live(root), "buttons");
      const spec = part(design(root), "buttons");
      if (!buttons || !spec) return;
      const want = Number.parseFloat(getComputedStyle(spec).marginTop);
      buttons.style.marginTop = `${want - (want - 6) * left}px`;
      move(live(root), "intro", 0, 0, 50 * depth);
    },
    measure: (root) => {
      const got = gap(live(root), "intro", "buttons", "y");
      const want = gap(design(root), "intro", "buttons", "y");
      return got === null || want === null ? null : result(got, want);
    },
    ruler: (root) => {
      const intro = now(live(root), "intro");
      const buttons = now(live(root), "buttons");
      const want = gap(design(root), "intro", "buttons", "y");
      if (!intro || !buttons || want === null) return null;
      // Beside the buttons where there is room, so the label doesn't cover the text.
      const x = root.offsetWidth > 900 ? buttons.right + 190 : buttons.left + 28;
      return { x1: x, y1: intro.bottom, x2: x, y2: buttons.top, text: px(buttons.top - intro.bottom, want) };
    },
  },
  {
    id: "padding",
    label: "Button text is centred",
    apply: (root, left, depth) => {
      const button = part(live(root), "button-0");
      if (!button) return;
      button.style.paddingLeft = `${24 - 16 * left}px`;
      button.style.paddingRight = `${24 + 16 * left}px`;
      move(live(root), "button-0", 0, 0, 54 * depth);
    },
    measure: (root) => {
      const button = now(live(root), "button-0");
      const label = now(live(root), "button-0-label");
      if (!button || !label) return null;
      const [before, after] = [label.left - button.left, button.right - label.right];
      return { ok: near(before, after), got: `${Math.round(before)} and ${Math.round(after)} px` };
    },
    ruler: (root) => {
      const button = now(live(root), "button-0");
      const label = now(live(root), "button-0-label");
      if (!button || !label) return null;
      const [before, after] = [label.left - button.left, button.right - label.right];
      const y = button.bottom + 9;
      return { x1: button.left, y1: y, x2: label.left, y2: y, text: near(before, after) ? `${Math.round(before)} px both sides` : `${Math.round(before)} px left, ${Math.round(after)} right` };
    },
  },
  {
    id: "height",
    label: "Buttons are the same height",
    apply: (root, left, depth) => {
      const button = part(live(root), "button-1");
      if (!button) return;
      button.style.height = `${52 - 13 * left}px`;
      move(live(root), "button-1", 0, 0, 54 * depth);
    },
    measure: (root) => {
      const one = now(live(root), "button-0");
      const two = now(live(root), "button-1");
      return one && two ? result(two.height, one.height) : null;
    },
    ruler: (root) => {
      const one = now(live(root), "button-0");
      const two = now(live(root), "button-1");
      return one && two ? { x1: two.right + 10, y1: two.top, x2: two.right + 10, y2: two.bottom, text: px(two.height, one.height) } : null;
    },
  },
];

// One number from 0 to 1 drives everything, so scrolling and the button play the same thing.
const TESTED = 0.16;
const FIRST = 0.18;
const STEP = 0.086;
const LENGTH = 0.115;
const FLAT = 0.9;
const between = (value: number, from: number, to: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));
const smooth = (value: number) => (value < 0.5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2);
const settle = (value: number) => 1 - (1 - value) ** 4;

export default function Inspector({ site }: { site: SiteText }) {
  const track = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const alone = useRef<Record<string, number>>({});
  const pointed = useRef<string | null>(null);
  const player = useRef<{ stop: () => void } | null>(null);
  const finished = useRef(false);
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [fixed, setFixed] = useState(false);
  const results = useResults(sheet, faults, true);

  const draw = useCallback(() => {
    const root = sheet.current;
    if (!root) return;
    const p = progress.current;
    const tilt = smooth(between(p, 0, 0.13)) - smooth(between(p, FLAT, 1));
    root.style.transform = tilt < 0.001 ? "" : `rotateX(${30 * tilt}deg) rotateZ(${-11 * tilt}deg) scale(${1 - 0.17 * tilt})`;
    root.style.setProperty("--tilt", tilt.toFixed(3));
    const scan = root.querySelector<HTMLElement>(".proto-scan")!;
    const sweep = between(p, 0.02, 0.15);
    scan.style.opacity = sweep > 0 && sweep < 1 ? "1" : "0";
    scan.style.transform = `translate3d(0, ${sweep * root.offsetHeight}px, ${70 * tilt}px)`;

    faults.forEach((fault, index) => {
      const start = FIRST + index * STEP;
      const done = Math.max(settle(between(p, start, start + LENGTH)), alone.current[fault.id] ?? 0);
      fault.apply(root, 1 - done, tilt);
    });
    const count = Math.min(faults.length, Math.floor(between(p, 0.03, 0.15) * faults.length + 0.01));
    setShown((previous) => (previous === count || finished.current ? previous : count));

    faults.forEach((fault, index) => {
      const start = FIRST + index * STEP;
      const ruler = root.querySelector<HTMLElement>(`[data-ruler="${fault.id}"]`)!;
      const line = index < count && p < 1 ? fault.ruler(root) : null;
      // A corrected ruler turns green, stays long enough to read, then steps aside.
      const gone = Math.max(between(p, start + LENGTH + 0.05, start + LENGTH + 0.09), (alone.current[fault.id] ?? 0) >= 1 ? between(p, 0.5, 0.6) : 0, between(p, 0.93, 0.98));
      const other = pointed.current !== null && pointed.current !== fault.id;
      ruler.style.opacity = line ? String((1 - gone) * (other ? 0.12 : 1)) : "0";
      if (!line) return;
      const length = Math.hypot(line.x2 - line.x1, line.y2 - line.y1);
      const vertical = Math.abs(line.y2 - line.y1) > Math.abs(line.x2 - line.x1) || (fault.id === "logo" && length < 1);
      ruler.dataset.ok = String(fault.measure(root)?.ok ?? false);
      ruler.style.transform = `translate3d(0, 0, ${(index < 2 ? 38 : 70) * tilt}px)`;
      const bar = ruler.firstElementChild as HTMLElement;
      const label = ruler.lastElementChild as HTMLElement;
      bar.style.width = `${length}px`;
      bar.style.transform = `translate(${line.x1}px, ${line.y1}px) rotate(${Math.atan2(line.y2 - line.y1, line.x2 - line.x1)}rad)`;
      label.textContent = line.text;
      label.style.transform = vertical
        ? `translate(${Math.max(line.x1, line.x2) + 11}px, ${(line.y1 + line.y2) / 2}px) translateY(-50%)`
        : `translate(${Math.min(line.x1, line.x2)}px, ${line.y1 + 9}px)`;
    });
  }, []);

  /** Ends the tall scroll track without the page appearing to move. */
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    progress.current = 1;
    draw();
    const element = track.current;
    if (element) {
      const spare = element.offsetHeight - (element.firstElementChild as HTMLElement).offsetHeight;
      const used = Math.min(window.scrollY, spare);
      element.dataset.done = "yes";
      if (used > 0) window.scrollTo({ top: window.scrollY - used, behavior: "instant" });
    }
    setShown(faults.length);
    setPlaying(false);
    setFixed(true);
  }, [draw]);

  const play = useCallback(
    (to: number, seconds: number) => {
      player.current?.stop();
      setPlaying(true);
      player.current = animate(progress.current, to, {
        duration: seconds,
        ease: "linear",
        onUpdate: (value) => {
          progress.current = Math.max(progress.current, value);
          draw();
        },
        onComplete: () => {
          setPlaying(false);
          if (to >= 1) finish();
        },
      });
    },
    [draw, finish],
  );

  useEffect(() => {
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (cancelled) return;
      if (reducedMotion()) finish();
      else draw();
    });
    const onScroll = () => {
      const element = track.current;
      if (!element || finished.current) return;
      const spare = element.offsetHeight - (element.firstElementChild as HTMLElement).offsetHeight;
      const value = spare > 0 ? between(window.scrollY, 0, spare) : 0;
      // What has been corrected stays corrected when scrolling back up.
      if (value <= progress.current) return;
      progress.current = value;
      draw();
      if (value >= 1) finish();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", draw);
    return () => {
      cancelled = true;
      player.current?.stop();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", draw);
    };
  }, [draw, finish]);

  const reported = faults.filter((fault) => results[fault.id]);
  const allOk = reported.length > 0 && reported.every((fault) => results[fault.id].ok);
  const phase: Phase = fixed ? "fixed" : shown === 0 ? "idle" : shown < faults.length ? "running" : playing ? "fixing" : "tested";

  // Every mistake corrected one by one: lay the page flat again.
  useEffect(() => {
    if (!allOk || phase !== "tested") return;
    // A short pause, so the last number can be read.
    const timer = window.setTimeout(() => play(1, 0.9), 450);
    return () => window.clearTimeout(timer);
  }, [allOk, phase, play]);

  const press = () => {
    if (phase === "idle") play(TESTED, 1.1);
    else if (phase === "tested") play(1, 5.6 * (1 - progress.current));
    else if (phase === "fixing") {
      player.current?.stop();
      finish();
    } else if (phase === "fixed") {
      finished.current = false;
      progress.current = 0;
      alone.current = {};
      if (track.current) delete track.current.dataset.done;
      window.scrollTo({ top: 0, behavior: "instant" });
      setFixed(false);
      setShown(0);
      draw();
    }
  };

  return (
    <section ref={track} aria-label="Opening" className="proto-track" data-done={fixed ? "yes" : undefined}>
      <div className="proto-stage proto-inspector border-b border-ink/25">
        <div className="proto-table">
          <div ref={sheet} className="proto-sheet">
            <Page site={site} ghost />
            <Page site={site} />
            <div className="proto-scan" aria-hidden="true" />
            <div aria-hidden="true" className="proto-rulers">
              {faults.map((fault) => (
                <div key={fault.id} data-ruler={fault.id} className="proto-ruler">
                  <span className="proto-ruler-bar" />
                  <span className="proto-ruler-label" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <Runner
          phase={phase}
          checks={reported.length ? reported : faults}
          results={results}
          shown={shown}
          onPress={press}
          onSkip={() => {
            player.current?.stop();
            finish();
          }}
          onFixOne={(id) => {
            animate(alone.current[id] ?? 0, 1, {
              duration: 0.55,
              ease: [0.77, 0, 0.175, 1],
              onUpdate: (value) => {
                alone.current[id] = value;
                draw();
              },
            });
          }}
          onPoint={(id) => {
            pointed.current = id;
            draw();
          }}
          hint="Or just scroll."
          className="proto-dock"
        />
      </div>
    </section>
  );
}

import { takeMagnifier } from "@/components/site/magnifier-pointer";
import type { Buddy, BuddyInput, Device } from "./buddy";

// The mascot's own life in the broken site, apart from the page's story. It stands by the
// terminal and enters each command on something different (a keyboard, a phone, a joystick, a
// large button, a microphone), and looks at what is being done. Besides that:
// - Pressed, it turns round once and comes back in its next outfit.
// - Held, it can be carried anywhere and put down there (in the air it hovers on its jetpack).
//   Thrown, it tumbles away and comes back to its place under a parachute or on its jetpack.
// - With the pointer on it, it takes the magnifier out of the pointer's hand.
// - Left alone for a few seconds, it goes after the pointer's magnifier, a different way each
//   time: it flies to it, climbs a ladder to it, floats up to it under balloons, fishes for it
//   with a rod, or pulls it in with a magnet.
// - Now and then a bug crawls along the bottom of the screen or flies across it, and it goes
//   after the bug with a net.
// Anything the visitor does sends it back to its place.

type Point = { x: number; y: number };
export type HelperFrame = {
  time: number;
  step: number;
  wide: number;
  tall: number;
  /** Shown: the broken site, past its first screen, not yet working. */
  on: boolean;
  /** Not shown yet, but it will be, and the page rests just now: the moment to make its picture and draw it once.
      Both hold the page up for a moment, which shows in a scroll and not in a page that stands still. */
  ahead: boolean;
  pointer: { x: number; y: number; on: boolean };
  /** A command is being typed now; turn says which command of the page it is, so that each gets a different thing to type on. */
  typing: boolean;
  turn: number;
  /** What is being done on the screen just now: it looks there. */
  aim: Point | null;
  cheer: number;
  /** Where its left edge stands when it has nothing else to do, in pixels from the left of the screen. */
  home: number;
  /** When the visitor last did something, in seconds. */
  active: number;
  /** False where the page behind it is light. */
  dark: boolean;
};

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** Standing, doing nothing: how it is drawn the first time, before it is shown. */
const STAND: Omit<BuddyInput, "time" | "dark"> = { look: null, aim: null, walk: 0, walked: 0, toss: 0, lob: 0, kick: 0, head: 0, hold: 0, cheer: 0, fly: 0, lean: 0, climbing: 0, rung: 0, typing: 0, spin: 0, outfit: 0 };
/** How many seconds the visitor does nothing before the mascot goes after the pointer. */
const IDLE = 3;
/** The ways it goes after the pointer's magnifier, in turn. */
const CHASES = ["jet", "rod", "ladder", "magnet", "balloons"] as const;
/** How fast it has to be let go of, in pixels a second, to count as thrown. */
const THROWN = 520;
const GRAVITY = 2100;

export function makeHelper(root: HTMLElement, calm: boolean) {
  let canvas: HTMLCanvasElement | null = null;
  let inner: HTMLElement | null = null;
  let fig: HTMLElement | null = null;
  let rig: { chute: SVGGElement | null; canopy: SVGGElement | null; lines: SVGLineElement[]; balloons: SVGGElement | null } = { chute: null, canopy: null, lines: [], balloons: null };
  let bugBox: HTMLElement | null = null;
  let cast: SVGPathElement | null = null;
  let buddy: Buddy | null = null;
  // The things it types on come with its picture, which is downloaded after the page.
  let devices: readonly Device[] = ["keys"];
  let asked = false;
  /** Its picture has drawn for the first time. */
  let drawn = false;
  let stopped = false;
  let step = 0.016;
  const ladder = document.createElement("div");
  ladder.className = "fx-ladder";
  ladder.setAttribute("aria-hidden", "true");
  ladder.dataset.lensSkip = "";
  root.append(ladder);

  /** Where its left edge is, and how far it has walked in all. */
  const walk = { x: Number.NaN, walked: 0 };
  /** Put down by the visitor: where it stays (its left edge), and how far above the ground (0 or less). Null: its usual place. */
  const rest = { x: null as number | null, lift: 0 };
  /** How far its picture is from where it stands, and how fast that changes. turn is how far it has tumbled, in degrees. */
  const off = { x: 0, y: 0, vx: 0, vy: 0, turn: 0, spin: 0 };
  /** How far into each pose it is, from 0 to 1. */
  const pose = { fly: 0, climbing: 0, rung: 0, float: 0, chute: 0, held: 0, sway: 0, rod: 0, magnet: 0, net: 0, hold: 0, typing: 0, cheer: 0 };
  let act: "none" | "chase" | "bug" | "held" | "thrown" | "home" = "none";
  /** Going after the pointer: which way, how far along, and where it walks to for the ladder. */
  const chase = { stage: "going" as "going" | "holding" | "back", way: "jet" as (typeof CHASES)[number], turn: 0, began: 0, ladder: 0, reach: 0, to: null as number | null, line: 0, reel: 0 };
  /** The bug: where it is, which way it goes, whether it crawls or flies, and how the mascot is doing with it. */
  const bug = { on: false, fly: false, x: 0, y: 0, dir: 1, seed: 0, began: 0, caught: 0, swing: 0, next: 0, turn: 0, to: null as number | null };
  /** Thrown: since when, and whether it comes back under a parachute or on its jetpack. */
  const thrown = { began: 0, jet: false, turn: 0, open: false };
  /** A press on it: where, when, whether it has become a carry, and where the pointer has been lately (for how fast it is let go). */
  const press = { on: false, id: -1, x: 0, y: 0, cx: 0, cy: 0, at: 0, carried: false, dx: 0, dy: 0, trail: [] as { x: number; y: number; t: number }[] };
  /** Pressed, it turns round once (spin, from 0 to 1) and comes back in its next outfit. */
  const dress = { outfit: 0, spin: 0 };
  let glass: Point | null = null;
  let hoop: Point | null = null;
  let taking = false;
  /** A fast sweep of the pointer catches its eye: watch is the time until which it looks at the pointer. */
  let rush = 0;
  let watch = 0;
  let lastX = 0;
  let seenOn = false;

  const written = new WeakMap<Element, Record<string, string>>();
  const put = (element: HTMLElement | SVGElement, key: string, value: string) => {
    let memo = written.get(element);
    if (!memo) written.set(element, (memo = {}));
    if (memo[key] === value) return;
    memo[key] = value;
    element.style.setProperty(key, value);
  };
  const attr = (element: Element, key: string, value: string) => {
    if (element.getAttribute(key) !== value) element.setAttribute(key, value);
  };
  const ease = (rate: number) => 1 - Math.exp(-step * rate);
  const toward = (value: number, goal: number, rate: number) => (Math.abs(goal - value) < 0.004 ? goal : mix(value, goal, ease(rate)));
  const seconds = () => performance.now() / 1000;

  const onDown = (event: PointerEvent) => {
    if (!(event.target instanceof Element) || !event.target.closest("[data-buddy-hit]") || !fig) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const box = fig.getBoundingClientRect();
    Object.assign(press, { on: true, id: event.pointerId, x: event.clientX, y: event.clientY, cx: event.clientX, cy: event.clientY, at: seconds(), carried: false, dx: event.clientX - box.left, dy: event.clientY - box.top, trail: [{ x: event.clientX, y: event.clientY, t: seconds() }] });
    // No text is selected, and no picture dragged, while it is carried.
    event.preventDefault();
  };
  const onMove = (event: PointerEvent) => {
    if (!press.on || event.pointerId !== press.id) return;
    const t = seconds();
    press.cx = event.clientX;
    press.cy = event.clientY;
    press.trail.push({ x: event.clientX, y: event.clientY, t });
    while (press.trail.length > 2 && t - press.trail[0].t > 0.12) press.trail.shift();
    if (!press.carried && !calm && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 7) {
      press.carried = true;
      // Whatever it was doing is over: it is in the visitor's hand now.
      Object.assign(chase, { stage: "going", ladder: 0, to: null, line: 0, reel: 0 });
      Object.assign(bug, { on: false, to: null, next: t + 30 });
      pose.net = 0;
      act = "held";
      root.dataset.carrying = "1";
    }
  };
  const onUp = (event: PointerEvent) => {
    if (!press.on || event.pointerId !== press.id) return;
    press.on = false;
    delete root.dataset.carrying;
    if (!press.carried) {
      // A plain press: it turns round once and comes back in its next outfit.
      if (act === "none" && dress.spin === 0) {
        dress.outfit += 1;
        dress.spin = 0.001;
      }
      return;
    }
    const first = press.trail[0];
    const last = press.trail[press.trail.length - 1];
    const lasted = Math.max(0.016, last.t - first.t);
    const stale = seconds() - last.t > 0.1;
    const vx = stale ? 0 : (last.x - first.x) / lasted;
    const vy = stale ? 0 : (last.y - first.y) / lasted;
    if (Math.hypot(vx, vy) > THROWN) {
      // Thrown: it flies off the way it was let go, turning over, and comes back by itself.
      off.vx = clamp(vx, -2600, 2600);
      off.vy = clamp(vy, -2600, 2600);
      off.spin = clamp(vx * 0.55, -900, 900) || 240;
      Object.assign(thrown, { began: seconds(), jet: thrown.turn % 2 === 1, open: false });
      thrown.turn += 1;
      // It no longer stays where it was put: what held it up there is now part of where it is thrown from.
      if (rest.x !== null) off.y += rest.lift;
      rest.x = null;
      rest.lift = 0;
      act = "thrown";
      return;
    }
    // Put down: it stays where it was left. Near the ground it stands; higher up it hovers.
    const box = fig?.getBoundingClientRect();
    const ground = window.innerHeight - (box?.height ?? 0) - groundGap();
    const top = box?.top ?? ground;
    rest.x = clamp(box?.left ?? walk.x, 4, window.innerWidth - (box?.width ?? 0) - 4);
    rest.lift = top > ground - 26 ? 0 : Math.max(top - ground, -(ground - 4));
    walk.x = rest.x;
    off.x = off.y = off.vx = off.vy = 0;
    act = "none";
  };
  /** How far its picture's bottom edge stands above the bottom of the screen. */
  const groundGap = () => (inner ? Math.max(0, window.innerHeight - inner.getBoundingClientRect().bottom) : 11);
  root.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);

  /** Flies its picture toward a place (as an offset from where it stands), no faster than top. Gives back how far it still is. */
  const flyTo = (goal: Point, top: number, grip = 5) => {
    const dx = goal.x - off.x;
    const dy = goal.y - off.y;
    const far = Math.hypot(dx, dy);
    const speed = Math.min(top, far * 2.8);
    off.vx = mix(off.vx, far ? (dx / far) * speed : 0, ease(grip));
    off.vy = mix(off.vy, far ? (dy / far) * speed : 0, ease(grip));
    off.x += off.vx * step;
    off.y += off.vy * step;
    return far;
  };
  const grounded = () => {
    off.x = off.y = off.vx = off.vy = 0;
  };
  const hideAll = () => {
    if (taking) {
      taking = false;
      takeMagnifier(null);
    }
    Object.assign(chase, { stage: "going", ladder: 0, to: null, line: 0, reel: 0 });
    Object.assign(pose, { fly: 0, climbing: 0, float: 0, chute: 0, held: 0, rod: 0, magnet: 0, net: 0, hold: 0 });
    Object.assign(off, { x: 0, y: 0, vx: 0, vy: 0, turn: 0, spin: 0 });
    // It comes back in at its usual place, wherever it was put before.
    rest.x = null;
    rest.lift = 0;
    walk.x = Number.NaN;
    bug.on = false;
    bug.to = null;
    act = "none";
    press.on = false;
    delete root.dataset.carrying;
    put(ladder, "opacity", "0");
    if (bugBox) put(bugBox, "opacity", "0");
    if (cast) put(cast, "opacity", "0");
    if (fig) {
      put(fig, "translate", "0px 0px");
      put(fig, "rotate", "0deg");
    }
  };

  /** Makes its picture, once: the code that draws it is downloaded after the page. */
  const ask = (target: HTMLCanvasElement) => {
    if (buddy || asked) return;
    asked = true;
    void import("./buddy")
      .then((module) => {
        if (stopped) return;
        buddy = module.makeBuddy(target);
        devices = module.DEVICES;
      })
      .catch(() => undefined);
  };

  return {
    collect() {
      canvas = root.querySelector<HTMLCanvasElement>(".fx-buddy-canvas");
      inner = root.querySelector<HTMLElement>(".fx-buddy-in");
      fig = root.querySelector<HTMLElement>(".fx-buddy-fig");
      const svg = root.querySelector<SVGSVGElement>(".fx-rig");
      rig = {
        chute: svg?.querySelector<SVGGElement>('[data-rig="chute"]') ?? null,
        canopy: svg?.querySelector<SVGGElement>("[data-canopy]") ?? null,
        lines: [...(svg?.querySelectorAll<SVGLineElement>('[data-rig="chute"] > line') ?? [])],
        balloons: svg?.querySelector<SVGGElement>('[data-rig="balloons"]') ?? null,
      };
      bugBox = root.querySelector<HTMLElement>(".fx-bug");
      cast = root.querySelector<SVGPathElement>(".fx-cast path");
    },
    frame(now: HelperFrame) {
      step = now.step;
      const { time, wide, tall, pointer } = now;
      if (!now.on || !canvas || !inner || !fig) {
        if (seenOn) hideAll();
        seenOn = false;
        if (now.ahead && canvas) {
          ask(canvas);
          if (buddy && !drawn && buddy.frame({ ...STAND, time, dark: now.dark })) drawn = true;
        }
        return;
      }
      if (!seenOn) {
        seenOn = true;
        // The first bug comes a little while after the mascot does.
        bug.next = time + 16;
      }
      ask(canvas);
      const box = canvas.getBoundingClientRect();
      if (!box.width) return;
      const roomy = wide >= 900 && !calm;
      /** Where its left edge stands when it has nothing else to do. */
      const homeX = clamp(now.home, 4, Math.max(4, wide - box.width - 4));
      // Where its picture stands with nothing added: on the ground at walk.x, or as high as the visitor left it.
      const lift = rest.x === null ? 0 : rest.lift;
      const base = { left: box.left - off.x, top: box.top - off.y - lift };
      const over = pointer.on && act !== "held" && pointer.x > box.left + box.width * 0.14 && pointer.x < box.right - box.width * 0.14 && pointer.y > box.top + box.height * 0.25 && pointer.y < box.bottom;
      const lens = glass ? { x: box.left + glass.x, y: box.top + glass.y } : null;
      const idle = time - now.active;

      // A fast sweep of the pointer from side to side catches its eye for a moment.
      if (pointer.on) rush += Math.abs(pointer.x - lastX);
      lastX = pointer.x;
      rush *= Math.exp(-step * 4);
      if (pointer.on && rush > clamp(wide * 0.3, 300, 520)) watch = time + 2.6;
      if (dress.spin > 0) {
        dress.spin += step / 0.7;
        if (dress.spin >= 1) dress.spin = 0;
      }

      // What it sets about by itself: after the pointer when left alone, after a bug now and then.
      if (act === "none" && roomy && !press.on) {
        if (time > bug.next && pose.hold < 0.02 && !over) {
          const fromLeft = base.left > wide / 2;
          const flies = lift < 0 || bug.turn % 2 === 1;
          Object.assign(bug, { on: true, fly: flies, dir: fromLeft ? 1 : -1, x: fromLeft ? -30 : wide + 30, y: flies ? tall * (0.24 + ((bug.turn * 0.37) % 0.24)) : tall - 15, seed: time, began: time, caught: 0, swing: 0, to: null });
          bug.turn += 1;
          act = "bug";
        } else if (pointer.on && lens && !over && pose.hold < 0.02 && idle > IDLE) {
          let way = CHASES[chase.turn % CHASES.length];
          // A ladder needs the ground under it.
          if (way === "ladder" && lift < 0) way = "jet";
          Object.assign(chase, { stage: "going", way, began: time, reach: Math.max(0, tall - pointer.y - 6), ladder: 0, to: null, line: 0, reel: 0 });
          chase.turn += 1;
          act = "chase";
        }
      }

      let aim = now.aim;
      /** Where the pointer's ring is carried to, while it is being pulled in. */
      let carried: Point | null = null;
      let lineTo: Point | null = null;
      let walkTo: number | null = null;
      const goals = { fly: 0, climbing: 0, float: 0, chute: 0, held: 0, rod: 0, magnet: 0 };
      let holding = over && act === "none";

      if (act === "chase") {
        // Anything the visitor does sends it back to its place.
        if (chase.stage !== "back" && (now.active > chase.began || !pointer.on)) chase.stage = "back";
        const after = chase.stage !== "back";
        const since = time - chase.began;
        aim = pointer;
        if (chase.way === "jet" || chase.way === "balloons") {
          // It lifts off and goes to the pointer until the glass in its hand is on it: fast on the jetpack, slowly under the balloons.
          const jet = chase.way === "jet";
          const aloft = Math.hypot(off.x, off.y) > 2;
          if (jet) goals.fly = after || aloft ? 1 : 0;
          else goals.float = after || aloft ? 1 : 0;
          const ready = jet ? since > 0.55 : pose.float > 0.9 || !after;
          const goal = after && lens ? { x: off.x + pointer.x - lens.x + (jet ? 0 : Math.sin(time * 1.3) * 10), y: off.y + pointer.y - lens.y } : { x: 0, y: 0 };
          if (ready) {
            const far = flyTo(goal, jet ? 720 : after ? 190 : 420, jet ? 5 : 3);
            if (chase.stage === "going" && far < 26) chase.stage = "holding";
            if (chase.stage === "back" && far < 3) {
              grounded();
              if (pose.fly < 0.05 && pose.float < 0.05) act = "none";
            }
          }
          holding = chase.stage === "holding";
        } else if (chase.way === "ladder") {
          // It walks until it stands under the pointer, a ladder comes up, and it climbs until the glass in its hand is on the pointer.
          const beside = lens ? pointer.x - lens.x : 0;
          const above = lens ? lens.y - pointer.y : 0;
          if (chase.stage === "going") {
            const walking = chase.ladder < 0.02;
            if (walking) chase.to = clamp(walk.x + beside, 4, wide - box.width - 4);
            const under = !walking || (Math.abs(beside) < 8 && Math.abs((chase.to ?? walk.x) - walk.x) < 2);
            if (under) {
              const climb = above > 24;
              chase.ladder = toward(chase.ladder, climb || off.y < -2 ? 1 : 0, 6);
              if (!climb && off.y > -2) chase.stage = "holding";
              else if (chase.ladder > 0.9) {
                goals.climbing = 1;
                const up = Math.min(Math.max(0, above), 250 * step);
                off.y -= up;
                pose.rung += up * 0.075;
                if (above < 8) chase.stage = "holding";
              }
            }
          } else if (chase.stage === "holding") {
            // At the top it turns round to the visitor, and holds the glass on the pointer.
            if (off.y < -2) off.y = Math.min(0, off.y - clamp(above, -40, 40) * ease(4));
          } else {
            // Back down: it slides, the ladder goes away, and it walks to its place.
            const down = off.y < -2;
            goals.climbing = down ? 1 : 0;
            off.y = down ? Math.min(0, off.y + 780 * step) : 0;
            if (!down) {
              chase.ladder = toward(chase.ladder, 0, 7);
              chase.to = null;
              if (chase.ladder < 0.03 && pose.climbing < 0.03) {
                chase.ladder = 0;
                act = "none";
              }
            }
          }
          walkTo = chase.to;
          holding = chase.stage === "holding";
        } else {
          // It stays where it is and brings the magnifier to itself: on a fishing line, or with a magnet.
          const rod = chase.way === "rod";
          if (after) {
            if (rod) goals.rod = chase.stage === "holding" ? 0 : 1;
            else goals.magnet = chase.stage === "holding" ? 0 : 1;
            if (chase.stage === "going" && lens) {
              // The line goes out to the pointer (or the magnet pulls at it), then the ring comes in.
              chase.line = clamp((since - 0.5) / 0.45);
              chase.reel = rod ? smooth(1.0, 1.9, since) : smooth(1.05, 1.5, since) ** 2;
              const shake = rod ? 0 : smooth(0.5, 1.05, since) * (1 - chase.reel) * 5;
              if (chase.line >= 1 || !rod) carried = { x: mix(pointer.x, lens.x, chase.reel) + Math.sin(time * 61) * shake, y: mix(pointer.y, lens.y, chase.reel) + Math.cos(time * 53) * shake };
              if (rod) lineTo = { x: mix(pointer.x, lens.x, chase.reel), y: mix(pointer.y, lens.y, chase.reel) };
              if (chase.reel >= 1) chase.stage = "holding";
            }
            holding = chase.stage === "holding";
            if (!rod && since < 0.5) carried = null;
          } else if (pose.rod < 0.05 && pose.magnet < 0.05) act = "none";
        }
      } else if (act === "bug") {
        // The bug goes its way; the mascot sees it, goes to it and brings its net down on it.
        const since = time - bug.began;
        if (!bug.caught) {
          if (bug.fly) {
            bug.x += bug.dir * 118 * step;
            bug.y += Math.cos((time - bug.seed) * 2.6) * 34 * step;
          } else bug.x += bug.dir * (58 + Math.sin((time - bug.seed) * 5) * 26) * step;
        }
        aim = { x: bug.x, y: bug.y };
        const net = hoop ? { x: box.left + hoop.x, y: box.top + hoop.y } : { x: box.left + box.width / 2, y: box.bottom - 10 };
        let near = false;
        if (bug.fly) {
          // On its jetpack, until its net is on the bug.
          goals.fly = bug.caught && Math.hypot(off.x, off.y) < 3 ? 0 : 1;
          if (!bug.caught && since > 0.5) near = flyTo({ x: off.x + bug.x - net.x, y: off.y + bug.y - net.y }, 640) < 34;
          else if (bug.caught && time - bug.caught > 0.5) {
            if (flyTo({ x: 0, y: 0 }, 640) < 3) grounded();
          } else flyTo({ x: off.x, y: off.y }, 0);
        } else if (!bug.caught && since > 0.7) {
          // On foot, to where the bug will be under its net.
          bug.to = clamp(bug.x - (net.x - box.left), 4, wide - box.width - 4);
          near = Math.abs(bug.x - net.x) < 26;
        }
        walkTo = bug.caught ? null : bug.to;
        if (near && !bug.swing) bug.swing = time;
        if (bug.swing) {
          pose.net = clamp((time - bug.swing) / 0.85);
          if (!bug.caught && pose.net > 0.42) bug.caught = time;
        }
        const gone = bug.x < -60 || bug.x > wide + 60;
        if ((bug.caught && pose.net >= 1 && Math.hypot(off.x, off.y) < 3 && pose.fly < 0.06) || (gone && !bug.swing)) {
          bug.on = false;
          bug.to = null;
          pose.net = 0;
          bug.next = time + 38 + ((bug.turn * 7) % 5) * 5;
          act = Math.hypot(off.x, off.y) > 3 ? "home" : "none";
        }
      } else if (act === "held") {
        // In the visitor's hand: it hangs from where it was taken, and swings with the hand.
        goals.held = 1;
        off.vx = mix(off.vx, (press.cx - press.dx - base.left - off.x) / Math.max(step, 0.008), ease(10));
        off.x = press.cx - press.dx - base.left;
        off.y = press.cy - press.dy - base.top - lift;
        aim = null;
      } else if (act === "thrown") {
        // Thrown: it tumbles away, bounces off the edges of the screen, and comes back under a parachute or on its jetpack.
        const since = time - thrown.began;
        const ground = -lift;
        if (!thrown.open && since > 0.45 && (off.vy > -260 || since > 1.1)) thrown.open = true;
        if (thrown.open && thrown.jet) {
          goals.fly = 1;
          off.spin = toward(off.spin, 0, 6);
          off.turn = toward(off.turn - Math.round(off.turn / 360) * 360, 0, 7);
          const home = homeX - base.left;
          const far = flyTo({ x: home, y: ground }, 760, 4);
          // Thrown hard, it is still going the way it was thrown when the jetpack starts: the edges of the screen hold it in.
          const left = base.left + off.x;
          if (left < 0 || left > wide - box.width) {
            off.x = clamp(left, 0, wide - box.width) - base.left;
            off.vx *= -0.4;
          }
          if (base.top + lift + off.y < 0) {
            off.y = -(base.top + lift);
            off.vy = Math.abs(off.vy) * 0.4;
          }
          if (far < 4 && Math.abs(off.turn) < 3) {
            walk.x = homeX;
            grounded();
            off.turn = 0;
            act = "none";
          }
        } else {
          off.vy += GRAVITY * step * (thrown.open ? 0.5 : 1);
          if (thrown.open) {
            // Under the canopy it comes down slowly, swinging, and drifts toward its place.
            goals.chute = 1;
            off.vy = mix(off.vy, Math.min(off.vy, 150), ease(4));
            off.vx = mix(off.vx, clamp((homeX - base.left - off.x) * 0.9, -160, 160), ease(1.6));
            off.spin = toward(off.spin, 0, 6);
            off.turn = toward(off.turn - Math.round(off.turn / 360) * 360, Math.sin(time * 2.4) * 7, 5);
          } else off.turn += off.spin * step;
          off.x += off.vx * step;
          off.y += off.vy * step;
          // The edges of the screen: it bounces off the sides and the top.
          const left = base.left + off.x;
          if (left < 0 || left > wide - box.width) {
            off.x = clamp(left, 0, wide - box.width) - base.left;
            off.vx *= -0.55;
            off.spin *= -0.6;
          }
          if (base.top + lift + off.y < 0) {
            off.y = -(base.top + lift);
            off.vy = Math.abs(off.vy) * 0.45;
          }
          if (off.y >= ground) {
            // Down: it stands where it landed, and walks to its place from there.
            walk.x = clamp(base.left + off.x, 4, wide - box.width - 4);
            grounded();
            off.turn = 0;
            off.spin = 0;
            act = "none";
          }
        }
        aim = null;
      } else if (act === "home") {
        // Still in the air after something else: back to its place on its jetpack.
        goals.fly = 1;
        if (flyTo({ x: 0, y: 0 }, 640) < 3) {
          grounded();
          act = "none";
        }
      }
      if (act === "none" && lift < -8) goals.fly = 1;

      for (const key of ["fly", "climbing", "float", "chute", "held", "rod", "magnet"] as const) pose[key] = toward(pose[key], goals[key], key === "held" ? 14 : key === "climbing" ? 8 : 5.5);
      pose.sway = toward(pose.sway, act === "held" ? clamp(off.vx / 900, -1, 1) : pose.chute > 0.1 ? Math.sin(time * 2.4) * 0.6 : 0, 7);
      pose.hold = toward(pose.hold, holding ? 1 : 0, 8);
      const busy = act !== "none" || pose.hold > 0.05;
      pose.typing = toward(pose.typing, now.typing && !busy ? 1 : 0, 12);

      // It walks along the bottom of the screen to where it should stand. Hovering, it stays where it was put.
      const home = rest.x ?? homeX;
      // It walks in from the nearer side of the screen.
      if (Number.isNaN(walk.x)) walk.x = roomy ? (home > wide / 2 ? wide + 12 : -box.width - 12) : home;
      const target = walkTo ?? (act === "none" || act === "chase" || act === "bug" || act === "home" ? home : walk.x);
      const gap = target - walk.x;
      const speed = clamp(gap * 5, -wide * 0.45, wide * 0.45);
      const moved = Math.abs(gap) < 0.5 || lift < 0 ? gap : speed * step;
      walk.x += moved;
      if (lift === 0) walk.walked += Math.abs(moved);
      const walking = lift === 0 && Math.abs(gap) >= 2 && Math.hypot(off.x, off.y) < 3;
      put(inner, "translate", `${walk.x.toFixed(1)}px 0`);
      const aloft = Math.min(1, Math.hypot(off.x, off.y + lift) / 40);
      const bob = Math.sin(time * 3.2) * 5 * Math.max(pose.fly, pose.float) * aloft;
      put(fig, "translate", `${off.x.toFixed(1)}px ${(off.y + lift + bob).toFixed(1)}px`);
      put(fig, "rotate", `${off.turn.toFixed(1)}deg`);
      put(ladder, "translate", `${(box.left - off.x + box.width / 2).toFixed(1)}px 0`);
      put(ladder, "height", `${(chase.reach * chase.ladder).toFixed(1)}px`);
      put(ladder, "opacity", Math.min(1, chase.ladder * 4).toFixed(3));

      const local = (point: Point | null) => (point ? { x: point.x - box.left, y: point.y - box.top } : null);
      // It looks at what is being done: the terminal while a command is typed, the tag on its way, the part being
      // checked. With nothing going on it looks over the page. It looks at the pointer only when the pointer is on
      // it, when it is after the pointer, or for a moment after a fast sweep.
      const eyed = pointer.on && (over || act === "chase" || time < watch) && act !== "bug";
      const middle = box.left + box.width / 2;
      const page = { x: middle + (wide * 0.5 - middle) * 0.22 + Math.sin(time * 0.37) * box.width * 0.5, y: box.top + box.height * 0.2 };
      const turnTo = act === "chase" && (chase.way === "rod" || chase.way === "magnet") ? pointer : act === "bug" && !bug.caught ? aim : act === "none" ? aim : null;
      const points = buddy?.frame({
        time,
        look: local(eyed ? pointer : (aim ?? page)),
        aim: local(turnTo),
        walk: walking ? clamp(speed / 140, -1, 1) : 0,
        walked: walk.walked,
        toss: 0,
        lob: 0,
        kick: 0,
        head: 0,
        hold: pose.hold,
        cheer: Math.max(now.cheer, bug.caught ? Math.sin(clamp((time - bug.caught - 0.3) / 0.7) * Math.PI) : 0),
        fly: pose.fly,
        lean: clamp(off.vx / 420, -1, 1),
        climbing: pose.climbing,
        rung: pose.rung,
        typing: pose.typing * (1 - pose.hold),
        device: devices[((now.turn % devices.length) + devices.length) % devices.length],
        float: pose.float,
        rod: pose.rod,
        magnet: pose.magnet,
        net: pose.net,
        held: pose.held,
        sway: pose.sway,
        chute: pose.chute,
        spin: dress.spin,
        // The outfit changes half way round, with its back to the visitor.
        outfit: dress.spin > 0 && dress.spin < 0.5 ? dress.outfit - 1 : dress.outfit,
        dark: now.dark,
      });
      if (points) {
        drawn = true;
        glass = { x: points.lens.x, y: points.lens.y };
        hoop = { x: points.hoop.x, y: points.hoop.y };
      }

      // The magnifier: in its hand while it holds it, or on its way to it along the line or toward the magnet.
      const inHand = holding && !!points;
      taking = inHand || !!carried;
      if (inHand && points) takeMagnifier({ x: box.left + points.lens.x, y: box.top + points.lens.y, r: Math.max(6, points.lens.r) });
      else if (carried) takeMagnifier({ x: carried.x, y: carried.y, r: 13, shown: true });
      else takeMagnifier(null);

      // The fishing line, from the rod's tip to its hook.
      if (cast) {
        const tip = points ? { x: box.left + points.tip.x, y: box.top + points.tip.y } : null;
        const out = pose.rod > 0.5 && tip && act === "chase" && chase.way === "rod" && chase.stage === "going" && chase.line > 0;
        if (out && tip) {
          const end = lineTo && chase.line >= 1 ? lineTo : { x: mix(tip.x, pointer.x, chase.line), y: mix(tip.y, pointer.y, chase.line) };
          const sag = (1 - chase.reel) * 26 * chase.line + 6;
          attr(cast, "d", `M${tip.x.toFixed(1)} ${tip.y.toFixed(1)}Q${((tip.x + end.x) / 2).toFixed(1)} ${((tip.y + end.y) / 2 + sag).toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`);
        }
        put(cast, "opacity", out ? "1" : "0");
      }
      // What it hangs under: a bunch of balloons from the hand that is up, or a canopy from both hands.
      if (rig.balloons && points) {
        put(rig.balloons, "opacity", pose.float.toFixed(3));
        if (pose.float > 0.01) attr(rig.balloons, "transform", `translate(${points.up.x.toFixed(1)} ${points.up.y.toFixed(1)}) rotate(${(Math.sin(time * 1.7) * 5 - clamp(off.vx / 60, -8, 8)).toFixed(1)}) scale(${(0.3 + 0.7 * pose.float).toFixed(3)})`);
      }
      if (rig.chute && rig.canopy && points) {
        put(rig.chute, "opacity", Math.min(1, pose.chute * 1.6).toFixed(3));
        if (pose.chute > 0.01) {
          const [a, b] = points.hands;
          const cx = (a.x + b.x) / 2 - pose.sway * 9;
          const cy = Math.min(a.y, b.y) - 30 - 62 * pose.chute;
          const size = 0.25 + 0.75 * pose.chute;
          attr(rig.canopy, "transform", `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${size.toFixed(3)})`);
          [-78, -39, 39, 78].forEach((x, index) => {
            const line = rig.lines[index];
            const hand = index < 2 ? a : b;
            if (!line) return;
            attr(line, "x1", (cx + x * size).toFixed(1));
            attr(line, "y1", cy.toFixed(1));
            attr(line, "x2", hand.x.toFixed(1));
            attr(line, "y2", hand.y.toFixed(1));
          });
        }
      }
      // The bug.
      if (bugBox) {
        const there = bug.on && !bug.caught;
        put(bugBox, "opacity", there ? "1" : "0");
        if (bugBox.dataset.on !== (there ? "1" : "0")) bugBox.dataset.on = there ? "1" : "0";
        if (bug.on) {
          put(bugBox, "translate", `${bug.x.toFixed(1)}px ${(bug.y + (bug.fly ? 0 : Math.sin((time - bug.seed) * 21) * 0.8)).toFixed(1)}px`);
          put(bugBox, "scale", `${bug.dir} 1`);
          if (bugBox.dataset.fly !== (bug.fly ? "1" : "0")) bugBox.dataset.fly = bug.fly ? "1" : "0";
        }
      }
    },
    dispose() {
      stopped = true;
      root.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      hideAll();
      buddy?.dispose();
      ladder.remove();
      takeMagnifier(null);
    },
  };
}
export type Helper = ReturnType<typeof makeHelper>;

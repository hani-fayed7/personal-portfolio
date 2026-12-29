"use client";

import { useEffect, useRef, useState } from "react";
import { makeGallery, type BuddyInput, type BuddyPoints, type Gallery, type GalleryCell } from "./buddy";
import { DEVICES, OUTFITS, type Device, type Outfit } from "./mascot";
import "./mascot-lab.css";

// The mascot by itself, for judging the figure: every outfit side by side, and every move in a
// loop, each at the size the helper has on the page (and two large ones, as on the About
// screen), on the dark page or the light one. One canvas draws all the figures; a second one
// under it draws plain stand-ins for what the page draws itself (the balloons, the canopy, the
// fishing line, the ladder, the bug), from the points the figure gives back.

type Point = { x: number; y: number };
type Size = { w: number; h: number };
type Extra = "balloons" | "canopy" | "line" | "pull" | "ladder" | "bug";
type Cell = {
  name: string;
  code?: string;
  /** What it is told to do at a moment, in a picture of this size. */
  make: (time: number, size: Size) => Partial<BuddyInput>;
  extra?: Extra;
  /** It keeps its own outfit, whatever is chosen for the moves. */
  own?: boolean;
  large?: boolean;
};

const OUTFIT_NAMES: Record<Outfit, string> = {
  tee: "T-shirt with a tick",
  jacket: "Jacket",
  hoodie: "Hoodie",
  stripes: "Striped top",
  dungarees: "Dungarees",
  vest: "Puffer vest",
  blazer: "Blazer and tie",
  suit: "Black suit",
  coat: "Lab coat",
  detective: "Detective",
  astronaut: "Astronaut",
  cape: "Cape",
};
const DEVICE_NAMES: Record<Device, string> = { keys: "Keyboard", phone: "Phone", stick: "Joystick", button: "One large button", mic: "Microphone" };

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** Goes from 0 to 1 and back once every `every` seconds: it is up for `on` of them. */
const pulse = (time: number, every: number, on: number, ramp = 0.3) => {
  const t = time % every;
  return smooth(0, ramp, t) * (1 - smooth(on, on + ramp, t));
};
/** Something up and to one side of it, to fish for or to pull in: on the left for one go, on the right for the next. */
const mark = (time: number, every: number, { w, h }: Size): Point => {
  const leftward = Math.floor(time / every) % 2 === 0;
  return { x: w / 2 + (leftward ? -1 : 1) * (w * 0.62 + Math.sin(time * 0.7) * 6), y: h * 0.16 + Math.cos(time * 0.9) * 8 };
};
/** One go at a bug with the net, as the page does it: it waits, then swings for 0.85 seconds. The bug is on the right for one go, on the left for the next. */
const NET = { every: 3.4, wait: 1.3, swing: 0.85, caught: 0.42 };
const netting = (time: number, { w, h }: Size, fly: number): Partial<BuddyInput> => {
  const go = Math.floor(time / NET.every);
  const since = time - go * NET.every;
  const net = clamp((since - NET.wait) / NET.swing);
  const right = go % 2 === 0;
  const bug = { x: w * (right ? 0.86 : 0.14), y: h - (fly ? 64 : 8) };
  // In the air it comes at the bug fast, leaning into its flight, and is still slowing as it swings.
  const lean = fly * (right ? 1 : -1) * 0.9 * smooth(NET.wait - 0.7, NET.wait - 0.2, since) * (1 - smooth(0.1, 0.6, net));
  return { net: net >= 1 ? 0 : net, aim: net > NET.caught ? null : bug, look: bug, fly, lean };
};
const still = (time: number): BuddyInput => ({ time, look: null, aim: null, walk: 0, walked: 0, toss: 0, lob: 0, kick: 0, head: 0, hold: 0, cheer: 0, fly: 0, lean: 0, climbing: 0, rung: 0, typing: 0, spin: 0, outfit: 0 });

const SECTIONS: { title: string; note: string; cells: Cell[] }[] = [
  {
    title: "Outfits",
    note: "It starts in the first one. On the page, a press on it brings the next.",
    cells: OUTFITS.map((code, index) => ({ name: OUTFIT_NAMES[code], code, own: true, make: () => ({ outfit: index }) })),
  },
  {
    title: "Ways to type a skill in",
    note: "Each command is entered on something different.",
    cells: DEVICES.map((device) => ({ name: DEVICE_NAMES[device], code: device, make: (time) => ({ typing: pulse(time, 3.8, 2.8, 0.25), device }) })),
  },
  {
    title: "Ways to get the magnifier",
    note: "Left alone, it goes after the pointer's magnifier, a different way each time.",
    cells: [
      {
        name: "Jetpack",
        code: "fly",
        make: (time) => {
          const fly = pulse(time, 4.4, 3.2, 0.5);
          return { fly, lean: Math.sin(time * 1.3) * 0.75 * fly };
        },
      },
      { name: "Ladder", code: "climbing", extra: "ladder", make: (time) => ({ climbing: pulse(time, 4.6, 3.4, 0.4), rung: time * 4.2 }) },
      { name: "Balloons", code: "float", extra: "balloons", make: (time) => ({ float: pulse(time, 4.8, 3.6, 0.5) }) },
      {
        name: "Fishing rod",
        code: "rod",
        extra: "line",
        make: (time, size) => {
          const to = mark(time, 5, size);
          return { rod: pulse(time, 5, 3.9, 0.4), aim: to, look: to };
        },
      },
      {
        name: "Magnet",
        code: "magnet",
        extra: "pull",
        make: (time, size) => {
          const to = mark(time, 5, size);
          return { magnet: pulse(time, 5, 3.9, 0.4), aim: to, look: to };
        },
      },
      { name: "Holding it", code: "hold", make: (time) => ({ hold: pulse(time, 3.8, 2.7, 0.3) }) },
    ],
  },
  {
    title: "Other moves",
    note: "The net comes down on a bug; picked up, it dangles; thrown, it comes back under a parachute.",
    cells: [
      { name: "Net, on the ground", code: "net", extra: "bug", make: (time, size) => netting(time, size, 0) },
      { name: "Net, in the air", code: "net + fly", extra: "bug", make: (time, size) => netting(time, size, 1) },
      { name: "Picked up", code: "held", make: (time) => ({ held: pulse(time, 4.2, 3.2, 0.12), sway: Math.sin(time * 3.1) * 0.9 }) },
      { name: "Parachute", code: "chute", extra: "canopy", make: (time) => ({ chute: pulse(time, 5.2, 4.2, 0.4), sway: Math.sin(time * 2.4) * 0.6 }) },
      { name: "Walking", code: "walk", make: (time) => ({ walk: Math.sin(time * 0.7) > 0 ? 1 : -1, walked: time * 70 }) },
      { name: "Pleased", code: "cheer", make: (time) => ({ cheer: clamp((time % 2.2) / 0.7) }) },
      {
        name: "Changing its outfit",
        code: "spin",
        own: true,
        make: (time) => {
          const go = Math.floor(time / 1.9);
          const spin = clamp((time - go * 1.9) / 0.7);
          // The outfit changes half way round, with its back to the visitor.
          return { spin: spin >= 1 ? 0 : spin, outfit: spin < 0.5 ? go : go + 1 };
        },
      },
      {
        name: "Looking about",
        code: "look",
        make: (time, { w, h }) => ({ look: { x: w / 2 + Math.sin(time * 0.9) * w * 1.7, y: h * 0.35 + Math.cos(time * 0.7) * h * 0.6 } }),
      },
    ],
  },
  {
    title: "Large, as on the About screen",
    note: "The black suit of the photograph, and the outfit it starts in.",
    cells: [
      { name: OUTFIT_NAMES.suit, code: "suit", own: true, large: true, make: (time, { w, h }) => ({ outfit: OUTFITS.indexOf("suit"), look: { x: w / 2 + Math.sin(time * 0.5) * w, y: h * 0.4 } }) },
      { name: OUTFIT_NAMES.tee, code: "tee", own: true, large: true, make: (time, { w, h }) => ({ outfit: 0, look: { x: w / 2 + Math.sin(time * 0.5 + 2) * w, y: h * 0.4 } }) },
    ],
  },
];
const CELLS = SECTIONS.flatMap((section) => section.cells);
/** Where each section's cells begin in that list. */
const FIRST = SECTIONS.map((_, index) => SECTIONS.slice(0, index).reduce((sum, section) => sum + section.cells.length, 0));
const TONES = {
  dark: { ink: "#f3f3f1", accent: "#5ab0ff", soft: "rgb(243 243 241 / 0.55)" },
  light: { ink: "#0b0b0c", accent: "#0068c9", soft: "rgb(11 11 12 / 0.5)" },
};

/** A plain stand-in for what the page draws itself, from the points the figure gave back. */
function standIn(ctx: CanvasRenderingContext2D, extra: Extra, at: BuddyPoints, cell: GalleryCell, time: number, tone: (typeof TONES)["dark"]) {
  const { w, h } = cell.box;
  const input = cell.input;
  const circle = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  };
  ctx.save();
  ctx.translate(cell.box.x, cell.box.y);
  ctx.lineCap = "round";
  ctx.lineWidth = 1.25;
  if (extra === "balloons") {
    const amount = input.float ?? 0;
    const size = 0.3 + 0.7 * amount;
    ctx.globalAlpha = amount;
    [
      { x: -18, y: -60, fill: tone.accent },
      { x: 3, y: -78, fill: tone.ink },
      { x: 22, y: -56, fill: tone.accent },
    ].forEach((balloon, index) => {
      const x = at.up.x + (balloon.x + Math.sin(time * 1.7 + index) * 2) * size;
      const y = at.up.y + balloon.y * size;
      ctx.strokeStyle = tone.soft;
      ctx.beginPath();
      ctx.moveTo(at.up.x, at.up.y);
      ctx.lineTo(x, y + 15 * size);
      ctx.stroke();
      ctx.fillStyle = balloon.fill;
      ctx.beginPath();
      ctx.ellipse(x, y, 12.5 * size, 15.5 * size, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (extra === "canopy") {
    const amount = input.chute ?? 0;
    const [a, b] = at.hands;
    const size = 0.25 + 0.75 * amount;
    const cx = (a.x + b.x) / 2 - (input.sway ?? 0) * 9;
    const cy = Math.min(a.y, b.y) - 30 - 62 * amount;
    ctx.globalAlpha = Math.min(1, amount * 1.6);
    ctx.strokeStyle = tone.soft;
    [-78, -39, 39, 78].forEach((x, index) => {
      const hand = index < 2 ? a : b;
      ctx.beginPath();
      ctx.moveTo(cx + x * size, cy);
      ctx.lineTo(hand.x, hand.y);
      ctx.stroke();
    });
    ctx.fillStyle = tone.accent;
    ctx.beginPath();
    ctx.moveTo(cx - 78 * size, cy);
    ctx.bezierCurveTo(cx - 74 * size, cy - 70 * size, cx + 74 * size, cy - 70 * size, cx + 78 * size, cy);
    for (const x of [58.5, 19.5, -19.5, -58.5]) ctx.quadraticCurveTo(cx + (x + 9.75) * size, cy - 9 * size, cx + (x - 19.5) * size, cy);
    ctx.fill();
  } else if (extra === "line" || extra === "pull") {
    const amount = (extra === "line" ? input.rod : input.magnet) ?? 0;
    const to = input.aim;
    if (to && amount > 0.02) {
      const shake = extra === "pull" ? amount : 0;
      const ring = { x: to.x + Math.sin(time * 61) * 2.5 * shake, y: to.y + Math.cos(time * 53) * 2.5 * shake };
      ctx.globalAlpha = smooth(0.3, 0.8, amount);
      if (extra === "line") {
        ctx.strokeStyle = tone.soft;
        ctx.beginPath();
        ctx.moveTo(at.tip.x, at.tip.y);
        ctx.quadraticCurveTo((at.tip.x + ring.x) / 2, (at.tip.y + ring.y) / 2 + 20, ring.x, ring.y - 11);
        ctx.stroke();
      }
      // The pointer's magnifier: a ring.
      ctx.strokeStyle = tone.ink;
      ctx.lineWidth = 2;
      circle(ring.x, ring.y, 11);
      ctx.stroke();
    }
  } else if (extra === "ladder") {
    const amount = input.climbing;
    ctx.globalAlpha = Math.min(1, amount * 1.5) * 0.7;
    ctx.strokeStyle = tone.ink;
    ctx.lineWidth = 2;
    for (const x of [-17, 17]) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + x, h);
      ctx.lineTo(w / 2 + x, 0);
      ctx.stroke();
    }
    // The figure stays where it is here, so the rungs go down past it.
    for (let y = ((input.rung / 0.075) % 17) - 17; y < h; y += 17) {
      if (y < 2) continue;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 17, y);
      ctx.lineTo(w / 2 + 17, y);
      ctx.stroke();
    }
  } else if ((input.net ?? 0) < NET.caught && time % NET.every > 0.25) {
    // The bug, where the hoop will come down: a body, a head and six legs.
    const { x, y } = at.hoop;
    ctx.fillStyle = tone.ink;
    ctx.strokeStyle = tone.ink;
    ctx.beginPath();
    ctx.ellipse(x, y, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(x + 6.5, y - 0.5, 2.4);
    ctx.fill();
    for (const leg of [-3.5, 0, 3.5]) {
      const kick = Math.sin(time * 21 + leg) * 1.2;
      ctx.beginPath();
      ctx.moveTo(x + leg, y - 3);
      ctx.lineTo(x + leg + kick, y - 7);
      ctx.moveTo(x + leg, y + 3);
      ctx.lineTo(x + leg - kick, y + 7);
      ctx.stroke();
    }
    // And the hoop's place, as a faint ring.
    ctx.globalAlpha = 0.25;
    circle(x, y, at.hoop.r);
    ctx.stroke();
  }
  ctx.restore();
}

export function MascotLab({ fonts }: { fonts: string }) {
  const root = useRef<HTMLElement>(null);
  const [page, setPage] = useState<"dark" | "light">("dark");
  const [outline, setOutline] = useState(false);
  const [worn, setWorn] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const main = root.current;
    const holder = main?.querySelector<HTMLElement>(".ml-canvases");
    if (!main || !holder) return;
    // The canvases are made here and thrown away on leaving: one whose 3D has been let go of cannot be drawn on again,
    // and Next keeps this page, hidden, after it is left.
    const under = document.createElement("canvas");
    const over = document.createElement("canvas");
    under.className = "ml-under";
    over.className = "ml-over";
    const ctx = under.getContext("2d");
    if (!ctx) return;
    const stages = [...main.querySelectorAll<HTMLElement>("[data-cell]")];
    let gallery: Gallery;
    try {
      gallery = makeGallery(over);
    } catch {
      // No 3D in this browser: say so, in place of the figures.
      const told = requestAnimationFrame(() => setFailed(true));
      return () => cancelAnimationFrame(told);
    }
    holder.append(under, over);
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      // Next keeps this page mounted, but hidden, after it is left: nothing is drawn then.
      if (!over.clientWidth) return;
      // Both canvases are as large as the window, and are moved to where the window is on the page.
      const shift = `translate3d(0, ${Math.max(0, -main.getBoundingClientRect().top).toFixed(1)}px, 0)`;
      under.style.transform = shift;
      over.style.transform = shift;
      const origin = over.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const wide = Math.round(origin.width * ratio);
      const tall = Math.round(origin.height * ratio);
      if (under.width !== wide || under.height !== tall) {
        under.width = wide;
        under.height = tall;
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, origin.width, origin.height);

      const time = performance.now() / 1000;
      const dark = main.dataset.page !== "light";
      const settings = { dark, outline: main.dataset.outline === "on" };
      const outfit = Number(main.dataset.worn) || 0;
      // Each figure is a little further on in time than the one before it, so that they do not all blink and move together.
      const own = (index: number) => time + index * 0.83;
      const cells = stages.map((stage, index): GalleryCell => {
        const cell = CELLS[index];
        const box = stage.getBoundingClientRect();
        const size = { w: box.width, h: box.height };
        return {
          box: { x: box.left - origin.left, y: box.top - origin.top, ...size },
          input: { ...still(own(index)), ...(cell.own ? null : { outfit }), ...cell.make(own(index), size), ...settings },
          high: cell.large ? 1.5 : undefined,
        };
      });
      gallery.frame(cells).forEach((at, index) => {
        const extra = CELLS[index].extra;
        if (at && extra) standIn(ctx, extra, at, cells[index], own(index), dark ? TONES.dark : TONES.light);
      });
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      gallery.dispose();
      under.remove();
      over.remove();
    };
  }, []);

  return (
    <main className={`ml ${fonts}`} ref={root} data-page={page} data-outline={outline ? "on" : "off"} data-worn={worn}>
      <div className="ml-canvases" aria-hidden="true" />
      <header className="ml-top">
        <h1>The mascot</h1>
        <p>
          Every outfit and every move of the helper in the “fix it” prototype, at the size it has on the page. The balloons, the canopy, the fishing line, the ladder and the bug are
          plain stand-ins here: the page draws its own.
        </p>
        {failed ? <p role="status">This browser could not draw the figures in 3D.</p> : null}
        <div className="ml-controls">
          <div className="ml-switch" role="group" aria-label="The page behind it">
            <button type="button" aria-pressed={page === "dark"} onClick={() => setPage("dark")}>
              Dark page
            </button>
            <button type="button" aria-pressed={page === "light"} onClick={() => setPage("light")}>
              Light page
            </button>
          </div>
          <div className="ml-switch" role="group" aria-label="Outline">
            <button type="button" aria-pressed={!outline} onClick={() => setOutline(false)}>
              No outline
            </button>
            <button type="button" aria-pressed={outline} onClick={() => setOutline(true)}>
              Outline
            </button>
          </div>
          <label className="ml-pick" htmlFor="ml-worn">
            Outfit for the moves
            <select id="ml-worn" value={worn} onChange={(event) => setWorn(Number(event.target.value))}>
              {OUTFITS.map((code, index) => (
                <option key={code} value={index}>
                  {OUTFIT_NAMES[code]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>
      {SECTIONS.map((section, part) => (
        <section key={section.title} className="ml-part">
          <h2>{section.title}</h2>
          <p>{section.note}</p>
          <ul className="ml-grid">
            {section.cells.map((cell, index) => (
              <li key={`${cell.code}-${cell.name}`} className="ml-cell" data-large={cell.large ? "" : undefined}>
                <div className="ml-stage" data-cell={FIRST[part] + index} />
                <p className="ml-name">{cell.name}</p>
                {cell.code ? <p className="ml-code">{cell.code}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

import { drawOverScene, startMagnifier } from "@/components/site/magnifier-pointer";
import type { Buddy, Device } from "./buddy";
import { makeHelper } from "./helper";
import type { Opening, Way } from "./scene";
import { makeTerminal, type Entry, type TrackState } from "./terminal";

// The prototype's loop. One frame at a time it follows the scroll (eased, so nothing jumps),
// flies the opening's camera, and works out how far each part of the broken site has been put
// right. Every skill is added at the one terminal (terminal.ts): this script asks it how far
// each command has got, sends the command's tag from the terminal to what it fixes, and lights
// the skill where it lands. It writes its numbers to the page as custom properties and the
// styles do the rest. The mascot that stands by the terminal has a script of its own (helper.ts).
// The visitor's scroll is only moved when they ask for it: by typing a command, or by a press
// on the terminal or on the line of time.

export type Live = { way: Way; version: number };
export type Hooks = { choose: (way: Way) => void };

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const words = (text: string | undefined) => (text ?? "").split(/\s+/).filter(Boolean);
/** Letters that grow wider under the pointer (the font's own width axis) go up to this width. */
const BROAD = 125;

type Point = { x: number; y: number };
/** How far the pointer has to move, in pixels, to count as the visitor doing something: a hand resting on a mouse moves it a little. */
const STIR = 14;
/** One skill of the first screen: its command at the terminal, and the parts it marks, fixes and checks. Its tag goes to each of them (stops), in that order. */
type Step = { element: HTMLElement; skill: string; key: string; marks: string[]; fixes: string[]; checks: string[]; stops: string[] };
type FirstScreen = { track: HTMLElement; stage: HTMLElement; parts: Map<string, HTMLElement>; steps: Step[]; pulse: HTMLElement | null; beam: SVGPathElement | null };
/** A skill in its place in a job or a project: the command that brings it (by), and its turn among those that command brings. */
type Tool = { element: HTMLElement; skill: string; by: string; nth: number; of: number };
/** A job or a project. len is how much scroll it takes in the broken site; its skills arrive between from and to of
    that, and the page moves on to the next one from slide on (each a share of len). */
type Holder = { element: HTMLElement; tools: Tool[]; len: number; from: number; to: number; slide: number };
type Row = { track: HTMLElement; stage: HTMLElement; count: HTMLElement | null; items: Holder[] };
type Stretch = { host: HTMLElement; low: number; reach: number; awake: boolean; items: { element: HTMLElement; wide: number; x: number; y: number }[] };
/** A word that melts into its sign: g is how far, from 0 to 1. Among all the tools (loose) the sign needs less room
    than the word, and the others on its line close up to it: left and width are the word's own place, slot the room
    its sign takes, a the share of the freed room that lies to its left (so the sign stays under the pointer), shift
    how far it stands from its own place now. */
type Star = { element: HTMLElement; word: HTMLElement | null; sign: HTMLElement | null; loose: boolean; g: number; fresh: boolean; left: number; width: number; slot: number; line: number; a: number; shift: number };
/** The large mascot beside the text of the first screen. Under the pointer it shows the photograph: r is how large the
    round opening is, rest how long the pointer has stayed, mx and my where the opening is (in the photograph's own box). */
type Figure = { inner: HTMLElement; photo: HTMLImageElement | null; r: number; rest: number; mx: number; my: number; typing: number; fixed: number };
/** The large mascot's picture: one canvas, which the figures of both ways in share. drawn: it has drawn for the first time. */
type Portrait = { canvas: HTMLCanvasElement; buddy: Buddy | null; suit: number; drawn: boolean };
/** A part that is checked again at the end: held is how long the pointer has been on it (0 to 1), c how far its check
    has run, done that it is set to run to its end, hand that the visitor checked it (and not the scroll). */
type Check = { element: HTMLElement; held: number; c: number; done: boolean; hand: boolean };

export function startRuntime(root: HTMLElement, live: { current: Live }, hooks: Hooks): () => void {
  const html = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pointer = { x: -1000, y: -1000, on: false };
  // The pointer stays a magnifier everywhere: it never turns into a frame around what can be pressed.
  // There it pulses, and carries a word that says what a press does.
  const stopMagnifier = startMagnifier({ wrap: false, label: { text: "click", font: `600 11px ${getComputedStyle(root).fontFamily}` } });
  const terminal = makeTerminal(root);
  const helper = makeHelper(root, calm);
  let opening: Opening | null = null;
  let stopped = false;
  let frame = 0;
  let seen = -1;
  let last = performance.now() / 1000;
  let step = 0.016;
  /** The opening: how far its scroll has got, which side is chosen, and whether that is settled. */
  let entry = 0;
  let side: Way = live.current.way;
  let seenWay: Way = live.current.way;
  let lean = side === "broken" ? 1 : 0;
  let settled = false;
  let picked = false;
  const look = { x: 0, y: 0 };
  /** True once the broken site has been checked again: from there on it is the working one. */
  let flipped = false;
  /** When the visitor last did something (the mascot waits for them to stop), where the scroll and the pointer were then. */
  const stirred = { at: performance.now() / 1000, scroll: window.scrollY, x: 0, y: 0 };
  /** What the mascots type on: the list comes with their picture, which is downloaded after the page. */
  let devices: readonly Device[] = ["keys"];
  // A skill on its way is carried by one of a few spare tags that lie over the page, so that nothing inside a job or a project has to move.
  const flyers = Array.from({ length: 12 }, () => {
    const element = document.createElement("span");
    element.className = "fx-flyer";
    element.setAttribute("aria-hidden", "true");
    // Not in the magnifier's copy of the page: a thing that lies over the page would be copied to the wrong place.
    element.dataset.lensSkip = "";
    root.append(element);
    return { element, key: null as Element | null, skill: "" };
  });

  let openTrack: HTMLElement | null = null;
  let openStage: HTMLElement | null = null;
  let mount: HTMLElement | null = null;
  let doors: HTMLElement[] = [];
  let first: FirstScreen | null = null;
  let figure: Figure | null = null;
  let portrait: Portrait | null = null;
  let jobs: (Row & { row: HTMLElement; rail: HTMLElement[] }) | null = null;
  let cards: Row | null = null;
  /** Everything checked again, then scanned. swept is how far the line of light has gone by itself; flood how far the
      working site's light has spread after it. */
  let run: { track: HTMLElement; stage: HTMLElement; count: HTMLElement | null; parts: Check[]; flood: number; swept: number } | null = null;
  let wheel: { track: HTMLElement; stage: HTMLElement; count: HTMLElement | null; items: HTMLElement[] } | null = null;
  /** A certificate's picture, brought to the middle of the screen: from which one, how far (g), and whether a press
      keeps it there (pinned) or it only stays while the pointer is on it. */
  let pop: { host: HTMLElement; pic: HTMLImageElement } | null = null;
  const shown = { from: null as HTMLElement | null, g: 0, open: false, pinned: false, away: 0, scroll: 0 };
  const hover = { pic: null as HTMLElement | null, at: 0 };
  let stretches: Stretch[] = [];
  let stars: Star[] = [];
  let cloud: HTMLElement | null = null;
  let sized = "";
  /** Measured once for a size of the window: the page's side margin, the height of the bar at the top, the terminal's size. */
  const measure = { pad: 0, bar: 0, termW: 0, termH: 0 };
  let lettered = false;
  void document.fonts?.ready.then(() => (lettered = true));
  const eased = new WeakMap<Element, number>();
  const written = new WeakMap<Element, Record<string, string>>();
  const marked = new WeakMap<Element, Record<string, string>>();
  /** Sets a style value only when it changed, so the page is not touched for nothing. */
  const put = (element: HTMLElement | SVGElement, key: string, value: string) => {
    let memo = written.get(element);
    if (!memo) written.set(element, (memo = {}));
    if (memo[key] === value) return;
    memo[key] = value;
    element.style.setProperty(key, value);
  };
  const mark = (element: HTMLElement, key: string, value: string) => {
    let memo = marked.get(element);
    if (!memo) marked.set(element, (memo = {}));
    if (memo[key] === value) return;
    memo[key] = value;
    element.dataset[key] = value;
  };
  const write = (element: HTMLElement | null, text: string) => {
    if (element && element.textContent !== text) element.textContent = text;
  };
  const ease = (rate: number) => 1 - Math.exp(-step * rate);
  const toward = (value: number, goal: number, rate: number) => (Math.abs(goal - value) < 0.004 ? goal : mix(value, goal, ease(rate)));
  /** How far a stretch of the page has been scrolled through, from 0 to 1, eased. */
  const through = (track: HTMLElement, tall: number) => {
    const box = track.getBoundingClientRect();
    const raw = clamp(-box.top / Math.max(1, box.height - tall));
    const before = eased.get(track) ?? raw;
    const p = Math.abs(raw - before) < 0.0004 ? raw : mix(before, raw, ease(6));
    eased.set(track, p);
    return { box, p };
  };

  const reveal = new IntersectionObserver(
    (entries) => {
      for (const item of entries) {
        if (!item.isIntersecting) continue;
        item.target.classList.add("is-in");
        reveal.unobserve(item.target);
      }
    },
    { rootMargin: "0px 0px -10% 0px" },
  );

  /** Finds the page's parts again: React swaps some of them when the way in changes. */
  const collect = () => {
    const find = <T extends Element>(selector: string, within: ParentNode = root) => within.querySelector<T>(selector);
    const all = <T extends HTMLElement>(selector: string, within: ParentNode = root) => [...within.querySelectorAll<T>(selector)];
    const holders = (selector: string): Holder[] =>
      all(selector).map((element) => ({
        element,
        tools: all("[data-tool]", element).map((tool) => ({ element: tool, skill: tool.dataset.skill ?? "", by: tool.dataset.by ?? "", nth: Number(tool.dataset.nth) || 0, of: Number(tool.dataset.of) || 1 })),
        len: Number(element.dataset.len) || 1,
        from: Number(element.dataset.from) || 0,
        to: Number(element.dataset.to) || 1,
        slide: Number(element.dataset.slide) || 1,
      }));
    openTrack = find<HTMLElement>(".fx-open");
    openStage = find<HTMLElement>(".fx-open-stage");
    mount = find<HTMLElement>(".fx-scene");
    doors = all(".fx-door");

    const fixTrack = find<HTMLElement>(".fx-fix");
    const fixStage = find<HTMLElement>(".fx-fix-stage");
    first = null;
    if (fixTrack && fixStage) {
      first = {
        track: fixTrack,
        stage: fixStage,
        parts: new Map(all("[data-fix]", fixTrack).map((element) => [element.dataset.fix ?? "", element])),
        steps: all(".fx-says li", fixTrack)
          .filter((item) => /^\d+$/.test(item.dataset.say ?? ""))
          .map((item) => ({ element: item, skill: item.dataset.skill ?? "", key: item.dataset.entry ?? "", marks: words(item.dataset.marks), fixes: words(item.dataset.fixes), checks: words(item.dataset.checks) }))
          .map((item) => ({ ...item, stops: [...item.marks, ...item.fixes, ...item.checks] })),
        pulse: find<HTMLElement>(".fx-pulse", fixTrack),
        beam: find<SVGPathElement>(".fx-beam path", fixTrack),
      };
    }
    // The large mascot: React makes a new figure when the way in changes. The mascot's canvas is this script's own,
    // and moves into the figure that is there, under the photograph.
    const figureIn = find<HTMLElement>(".fx-figure-in");
    if (figure?.inner !== figureIn) figure = figureIn ? { inner: figureIn, photo: find<HTMLImageElement>(".fx-figure-photo"), r: 0, rest: 0, mx: 0, my: 0, typing: 0, fixed: 1 } : null;
    if (portrait && figureIn && portrait.canvas.parentElement !== figureIn) figureIn.prepend(portrait.canvas);

    const jobsTrack = find<HTMLElement>(".fx-jobs");
    const jobsStage = find<HTMLElement>(".fx-jobs-stage");
    const jobsRow = find<HTMLElement>(".fx-jobs-row");
    jobs = jobsTrack && jobsStage && jobsRow ? { track: jobsTrack, stage: jobsStage, row: jobsRow, rail: all("[data-rail]", jobsTrack), count: find<HTMLElement>("[data-count]", jobsTrack), items: holders("[data-job]") } : null;
    const cardsTrack = find<HTMLElement>(".fx-works");
    const cardsStage = find<HTMLElement>(".fx-works-stage");
    cards = cardsTrack && cardsStage ? { track: cardsTrack, stage: cardsStage, count: find<HTMLElement>("[data-count]", cardsTrack), items: holders("[data-card]") } : null;
    const runTrack = find<HTMLElement>(".fx-run");
    const runStage = find<HTMLElement>(".fx-run-stage");
    run =
      runTrack && runStage
        ? { track: runTrack, stage: runStage, count: find<HTMLElement>("[data-run-count]", runTrack), parts: all("[data-run-part]", runTrack).map((element) => ({ element, held: 0, c: 0, done: false, hand: false })), flood: 0, swept: 0 }
        : null;
    const wheelTrack = find<HTMLElement>(".fx-certs");
    const wheelStage = find<HTMLElement>(".fx-certs-stage");
    wheel = wheelTrack && wheelStage ? { track: wheelTrack, stage: wheelStage, count: find<HTMLElement>("[data-count]", wheelTrack), items: all("[data-cert]", wheelTrack) } : null;
    const popHost = find<HTMLElement>(".fx-pop");
    const popPic = find<HTMLImageElement>(".fx-pop-pic");
    pop = popHost && popPic ? { host: popHost, pic: popPic } : null;
    Object.assign(shown, { from: null, g: 0, open: false, pinned: false });
    hover.pic = null;

    // Letters and words that grow wider under the pointer: the name, the languages, the email address.
    const stretch = (host: HTMLElement | null, low: number, reach: number): Stretch[] =>
      host ? [{ host, low, reach, awake: true, items: all("[data-stretch]", host).map((element) => ({ element, wide: low, x: 0, y: 0 })) }] : [];
    stretches = [...stretch(openStage, 78, 150), ...stretch(find<HTMLElement>(".fx-school"), 78, 130), ...stretch(find<HTMLElement>(".fx-contact"), 78, 130)];

    cloud = find<HTMLElement>(".fx-cloud");
    // What melts into its sign under the pointer: each tool among all the tools, and the links to other sites.
    const star = (element: HTMLElement, loose: boolean): Star => ({
      element,
      word: find<HTMLElement>(".fx-star-word", element),
      sign: find<HTMLElement>(".fx-star-sign", element),
      loose,
      g: 0,
      fresh: true,
      left: 0,
      width: 0,
      slot: 0,
      line: 0,
      a: 0.5,
      shift: 0,
    });
    stars = [...all(".fx-star").map((element) => star(element, true)), ...all("[data-morph]").map((element) => star(element, false))];
    sized = "";
    for (const flyer of flyers) {
      flyer.key = null;
      flyer.element.style.opacity = "0";
      written.delete(flyer.element);
    }
    reveal.disconnect();
    all(".fx-calm, .fx-belt, .fx-school, .fx-contact").forEach((element) => reveal.observe(element));
    if (opening && mount && opening.canvas.parentElement !== mount) mount.append(opening.canvas);
    terminal.collect();
    helper.collect();
  };

  /** The visitor did something: the mascot's wait starts again. */
  const stir = () => (stirred.at = performance.now() / 1000);
  const onMove = (event: PointerEvent) => {
    const mouse = event.pointerType === "mouse" && !calm;
    const moved = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.on = mouse;
    // A hand resting on the mouse still moves it a little: only a real move counts.
    if (Math.hypot(pointer.x - stirred.x, pointer.y - stirred.y) > STIR) {
      stirred.x = pointer.x;
      stirred.y = pointer.y;
      stir();
    }
    // A certificate's picture comes to the middle when the pointer is moved onto it and stays there a moment.
    // (Only a real move counts: a picture that scrolls under a pointer at rest does not.)
    if (mouse && moved > 1) {
      const pic = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-cert-pic]") : null;
      if (pic !== hover.pic) Object.assign(hover, { pic, at: performance.now() / 1000 });
    }
  };
  // Scrolling says where the pointer is too. Without this the page would not know it until the mouse itself moved:
  // someone who loads the page and only scrolls would never be found by the mascot.
  const onWheel = (event: WheelEvent) => {
    if (calm) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.on = true;
    stirred.x = pointer.x;
    stirred.y = pointer.y;
    stir();
  };
  // A finger never moves the pointer about, but where it comes down is where the next thing happens.
  const onDown = (event: PointerEvent) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    stir();
  };
  const onLeave = () => (pointer.on = false);
  const openPop = (from: HTMLElement, pinned: boolean) => {
    const source = from.querySelector("img");
    if (!pop || !source) return;
    const address = source.currentSrc || source.src;
    if (pop.pic.getAttribute("src") !== address) pop.pic.setAttribute("src", address);
    if (shown.from && shown.from !== from) mark(shown.from, "away", "0");
    Object.assign(shown, { from, open: true, pinned, away: 0, scroll: window.scrollY });
  };
  const closePop = () => {
    shown.open = false;
    shown.pinned = false;
    hover.pic = null;
  };
  const onKey = (event: KeyboardEvent) => {
    stir();
    if (event.key === "Escape" && shown.open) closePop();
  };
  // A press on an opening (the scroll that follows is the visitor's own), on the line of time, on a certificate's
  // picture, or on a part to be checked again.
  const onClick = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target : null;
    const door = target?.closest<HTMLElement>("[data-door]");
    if (door) {
      side = door.dataset.door === "broken" ? "broken" : "works";
      picked = true;
      return;
    }
    // A certificate's picture: a press brings it to the middle and keeps it there; the next press anywhere sends it back.
    const pic = target?.closest<HTMLElement>("[data-cert-pic]");
    if (shown.open) {
      if (pic && pic === shown.from && !shown.pinned) shown.pinned = true;
      else closePop();
      return;
    }
    if (pic) {
      openPop(pic, true);
      return;
    }
    // The line of time: a press on a job goes to it, to where it is whole.
    const stop = target?.closest<HTMLElement>("[data-rail]");
    if (stop && jobs) {
      const index = clamp(Number(stop.dataset.rail) || 0, 0, jobs.items.length - 1);
      const box = jobs.track.getBoundingClientRect();
      let share = index / Math.max(1, jobs.items.length - 1);
      if (root.dataset.fixing === "1") {
        const total = jobs.items.reduce((sum, item) => sum + item.len, 0);
        const before = jobs.items.slice(0, index).reduce((sum, item) => sum + item.len, 0);
        const job = jobs.items[index];
        share = (before + job.len * (job.to + (job.slide - job.to) * 0.5)) / Math.max(1, total);
      }
      window.scrollTo({ top: window.scrollY + box.top + share * Math.max(1, box.height - window.innerHeight) + 1, behavior: calm ? "instant" : "smooth" });
      return;
    }
    // A press on a part of the last screen checks it at once.
    const pressed = target?.closest<HTMLElement>("[data-run-part]");
    const part = pressed && run?.parts.find((item) => item.element === pressed);
    if (part && !part.done) Object.assign(part, { done: true, hand: true });
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("keydown", onKey);
  document.addEventListener("pointerleave", onLeave);
  root.addEventListener("click", onClick);
  root.dataset.live = "";
  if (calm) root.dataset.still = "";

  // A little film grain over everything, drawn once.
  const grain = root.querySelector<HTMLCanvasElement>(".fx-grain");
  const paper = grain?.getContext("2d");
  if (grain && paper) {
    grain.width = grain.height = 180;
    const dots = paper.createImageData(180, 180);
    for (let index = 0; index < dots.data.length; index += 4) {
      const value = Math.random() * 255;
      dots.data[index] = dots.data[index + 1] = dots.data[index + 2] = value;
      dots.data[index + 3] = 255;
    }
    paper.putImageData(dots, 0, 0);
    root.style.setProperty("--grain", `url(${grain.toDataURL()})`);
  }

  // The large mascot is drawn on one canvas, made here as the page starts and shared by both ways in. Making a mascot
  // and drawing it for the first time each hold the page up for a moment (about 40 ms here, and more in the graphics
  // process). Made when the figure first scrolled into view, that moment fell in the scroll; at the start nothing moves yet.
  if (!calm) {
    const canvas = document.createElement("canvas");
    canvas.className = "fx-figure-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const mine: Portrait = { canvas, buddy: null, suit: 0, drawn: false };
    portrait = mine;
    void Promise.all([import("./buddy"), import("./mascot")])
      .then(([module, wardrobe]) => {
        if (stopped) return;
        // It stands as a portrait does: the whole figure, with a little room above it for when it is pleased.
        mine.buddy = module.makeBuddy(canvas, { high: 1.5 });
        mine.suit = Math.max(0, (wardrobe.OUTFITS as readonly string[]).indexOf("suit"));
        devices = module.DEVICES;
      })
      .catch(() => undefined);
  }

  // The 3D is downloaded after the page. Without it the opening is two plain buttons.
  if (!calm) {
    void import("./scene")
      .then((module) => {
        if (stopped) return;
        opening = module.makeOpening();
        if (mount) mount.append(opening.canvas);
        root.dataset.stage = "on";
      })
      .catch(() => {
        root.dataset.stage = "off";
        root.dataset.still = "";
      });
  }

  /** Where a skill's tag stops at a part of the first screen: its middle. (The picture has two faults: the second is marked lower down.) */
  const spotOf = (element: HTMLElement, host: DOMRect) => {
    const box = element.getBoundingClientRect();
    return { x: box.left + box.width / 2 - host.left, y: box.top + box.height * (element.dataset.fix === "place" ? 0.78 : 0.5) - host.top };
  };
  /** Shows a skill on its way at a place on the screen, or (with no skill) puts it away. key is whose it is. It comes as
      a tag with its name, or as its sign alone. */
  const tag = (key: Element, skill: string | null, at?: Point, kind: "tag" | "sign" = "tag", size = 1, opacity = 1) => {
    let flyer = flyers.find((item) => item.key === key);
    if (!skill || !at) {
      if (flyer) {
        flyer.key = null;
        put(flyer.element, "opacity", "0");
      }
      return;
    }
    flyer ??= flyers.find((item) => !item.key);
    if (!flyer) return;
    if (flyer.key !== key || flyer.skill !== skill) {
      flyer.key = key;
      flyer.skill = skill;
      const source = terminal.sign(skill);
      flyer.element.replaceChildren(...[...(source?.childNodes ?? [])].map((node) => node.cloneNode(true)));
      flyer.element.dataset.group = source?.dataset.group ?? "";
    }
    mark(flyer.element, "kind", kind);
    put(flyer.element, "translate", `calc(${at.x.toFixed(1)}px - 50%) calc(${at.y.toFixed(1)}px - 50%)`);
    put(flyer.element, "scale", size.toFixed(3));
    put(flyer.element, "opacity", opacity.toFixed(2));
  };
  /** Which job or project the scroll has reached in the broken site, and how far through its stretch (each has its own length). */
  const locate = (p: number, items: Holder[]) => {
    let left = p * items.reduce((sum, item) => sum + item.len, 0);
    for (let index = 0; index < items.length; index += 1) {
      const len = items[index].len;
      if (left <= len || index === items.length - 1) return { at: index, u: clamp(left / len) };
      left -= len;
    }
    return { at: 0, u: 0 };
  };
  /** How far a skill has come to its place in a job or a project (1: it stands there), from the command that brings it. */
  const arrival = (tool: Tool, by: Entry | undefined) => {
    if (!by) return 1;
    if (tool.of <= 1) return by.go;
    // The kept skills leave one after the other, and are all in when the command is done.
    const start = (tool.nth / tool.of) * 0.5;
    return clamp((by.go - start) / 0.5);
  };

  /** What is measured once for a size of the window: where each tool stands among all the tools, line by line, and what the terminal needs. */
  const size = (key: string) => {
    if (key === sized) return;
    sized = key;
    let line = -1;
    let before = Infinity;
    for (const star of stars) {
      const item = star.element.parentElement;
      if (!item || !star.loose) continue;
      // A tool that stands further left than the one before it starts a new line.
      if (item.offsetLeft <= before) line += 1;
      before = item.offsetLeft;
      const style = getComputedStyle(star.element);
      star.left = item.offsetLeft;
      star.width = item.offsetWidth;
      star.slot = parseFloat(style.fontSize) * 1.5 + parseFloat(style.paddingLeft) * 2;
      star.line = line;
    }
    const bar = root.querySelector<HTMLElement>(".fx-top");
    const box = terminal.box();
    measure.pad = bar ? parseFloat(getComputedStyle(bar).paddingLeft) || 0 : 0;
    measure.bar = bar?.offsetHeight ?? 0;
    measure.termW = box?.width ?? 0;
    measure.termH = box?.height ?? 0;
    // The styles keep other things clear of the terminal.
    root.style.setProperty("--term-w", `${measure.termW.toFixed(0)}px`);
    root.style.setProperty("--term-h", `${measure.termH.toFixed(0)}px`);
    root.style.setProperty("--term-top", `${(measure.bar + 2).toFixed(0)}px`);
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const time = now / 1000;
    step = Math.min(0.05, Math.max(0.001, time - last));
    last = time;
    const settings = live.current;
    if (settings.version !== seen) {
      seen = settings.version;
      collect();
    }
    const tall = window.innerHeight;
    const wide = window.innerWidth;
    size(`${seen} ${wide} ${tall} ${lettered}`);
    const still = root.hasAttribute("data-still");
    // A choice made in the page itself (the switch at the top) wins over the one made here.
    if (settings.way !== seenWay) {
      seenWay = settings.way;
      side = settings.way;
    }
    const fixing = settings.way === "broken" && !still;
    mark(root, "fixing", fixing ? "1" : "0");
    // Scrolling counts as the visitor doing something, like moving the pointer or pressing a key.
    if (Math.abs(window.scrollY - stirred.scroll) > 2) {
      stirred.scroll = window.scrollY;
      stirred.at = time;
    }
    /** What the mascots see in this frame: cheer runs from 0 to 1 when something has gone well; aim is what is being done just now, on the screen. */
    const doing = { cheer: 0, aim: null as Point | null };
    /** True for the stretch of the page that now fills the screen. */
    const here = (box: DOMRect) => box.top < tall * 0.5 && box.bottom > tall * 0.5;
    const near = (box: DOMRect) => box.bottom > -tall * 0.5 && box.top < tall * 1.5;
    // How far each stretch of the page has been scrolled through. The terminal's commands go by it.
    const state = (track: HTMLElement | null | undefined): TrackState | undefined => {
      if (!track || still) return undefined;
      const { box, p } = through(track, tall);
      return { box, p, here: here(box) };
    };
    const at = { fix: state(first?.track), jobs: state(jobs?.track), works: state(cards?.track), run: fixing ? state(run?.track) : undefined };
    terminal.read(fixing ? at : {});
    const typing = fixing && terminal.typing();
    if (typing) doing.aim = terminal.line();

    // The opening.
    let flood = 0;
    let past = false;
    if (openTrack && openStage) {
      const box = openTrack.getBoundingClientRect();
      const raw = still ? 0 : clamp(-box.top / Math.max(1, box.height - tall));
      entry = Math.abs(raw - entry) < 0.0004 ? raw : mix(entry, raw, ease(6));
      // Past the opening: its flight is over, or it has been scrolled away faster than the flight could follow.
      const leaving = !still && box.bottom < tall - 2;
      past = still ? box.bottom < tall * 0.5 : entry >= 0.999 || leaving;
      // While both openings are in view the pointer chooses; once the camera is on its way the choice holds.
      if (entry < 0.02) picked = false;
      if (entry < 0.24) settled = false;
      if (!settled) {
        if (pointer.on && !picked && !still) side = pointer.x < wide / 2 ? "works" : "broken";
        if (entry > 0.3) {
          settled = true;
          if (side !== settings.way) hooks.choose(side);
        }
      }
      lean = mix(lean, side === "broken" ? 1 : 0, ease(5));
      look.x = mix(look.x, pointer.on ? (pointer.x / wide) * 2 - 1 : 0, ease(3));
      look.y = mix(look.y, pointer.on ? (pointer.y / tall) * 2 - 1 : 0, ease(3));
      mark(root, "side", side);
      if (opening && !still && box.bottom > 0) {
        const result = opening.frame({ time, progress: entry, lean, pointerX: look.x, pointerY: look.y, pointerOn: pointer.on }, openStage);
        flood = result.flood;
        for (const door of doors) {
          const spot = door.dataset.door === "broken" ? result.broken : result.works;
          put(door, "translate", `calc(${spot.x.toFixed(1)}px - 50%) ${spot.y.toFixed(1)}px`);
        }
        if (pointer.y < box.bottom) drawOverScene(opening.canvas);
      }
      put(openStage, "--p", entry.toFixed(4));
      put(openStage, "--flood", (leaving ? Math.max(flood, 1) : flood).toFixed(4));
      // Once its light fills the screen the opening has nothing more to show: it lets go of its own dark and of the 3D
      // picture, and the light thins out over the site behind it. So no edge is seen when it scrolls away.
      mark(openStage, "flooded", flood > 0.995 || leaving ? "1" : "0");
      put(openStage, "--after", (leaving ? 1 : smooth(0.93, 1, entry)).toFixed(4));
    }
    const inside = past || flood > 0.995;
    mark(root, "inside", inside || still ? "1" : "0");

    // Letters grow wider under the pointer and settle back after it.
    for (const group of stretches) {
      const box = group.host.getBoundingClientRect();
      const showing = box.bottom > 0 && box.top < tall && !still;
      if (!showing && !group.awake) continue;
      const under = showing && pointer.on && pointer.y > box.top - group.reach && pointer.y < box.bottom + group.reach;
      if (under) {
        for (const item of group.items) {
          const spot = item.element.getBoundingClientRect();
          item.x = spot.left + spot.width / 2;
          item.y = spot.top + spot.height / 2;
        }
      }
      group.awake = false;
      for (const item of group.items) {
        const dx = item.x - pointer.x;
        const dy = (item.y - pointer.y) * 0.7;
        const goal = under ? mix(group.low, BROAD, Math.exp(-(dx * dx + dy * dy) / (group.reach * group.reach))) : group.low;
        item.wide = Math.abs(goal - item.wide) < 0.15 ? goal : mix(item.wide, goal, ease(8));
        if (item.wide !== group.low) group.awake = true;
        put(item.element, "font-variation-settings", `"wdth" ${item.wide.toFixed(1)}`);
      }
    }

    // A tool among all the tools, or a link to another site, melts into its sign when pointed at: the word blurs and
    // narrows as the sign comes out of the same blur, and a filter gives the two one hard edge on the way.
    for (const star of stars) {
      const pointed = star.loose ? star.element.getAttribute("aria-pressed") === "true" : star.element.matches(":hover, :focus-visible");
      const goal = !still && pointed ? 1 : 0;
      if (star.g === goal && !star.fresh) continue;
      star.g = star.fresh || Math.abs(goal - star.g) < 0.004 ? goal : mix(star.g, goal, ease(6.5));
      star.fresh = false;
      const g = star.g;
      /** there: how much of it is to be seen, from 0 to 1. */
      const show = (element: HTMLElement, there: number, scale: number) => {
        put(element, "--blur", `${there >= 1 ? 0 : Math.min(40, 8 / Math.max(0.01, there) - 8).toFixed(1)}px`);
        put(element, "--there", there <= 0 ? "0" : (there ** 0.4).toFixed(3));
        put(element, "--size", scale.toFixed(3));
      };
      if (star.word) show(star.word, 1 - g, mix(1, 0.4, g));
      if (star.sign) show(star.sign, g, mix(0.5, 1, g));
      const melting = g > 0 && g < 1;
      mark(star.element, "melt", melting ? "1" : "0");
      put(star.element, "filter", melting ? "url(#fx-melt)" : "none");
    }
    // A sign takes less room than its word, so the others on the line close up to it, from both sides. The sign stays
    // under the pointer: it slides along inside its word's place as the pointer does, and the others follow. Where a
    // tool is pointed at never moves (only what is drawn does), so pointing stays steady however fast the pointer goes.
    if (cloud && stars.some((star) => star.loose && (star.g > 0 || star.shift !== 0))) {
      const loose = stars.filter((star) => star.loose);
      const box = cloud.getBoundingClientRect();
      const pointed = pointer.on && pointer.y > box.top - 40 && pointer.y < box.bottom + 40;
      let from = 0;
      while (from < loose.length) {
        let to = from;
        while (to < loose.length && loose[to].line === loose[from].line) to += 1;
        /** How much room each one on this line gives up now. */
        const freed = (star: Star) => star.g * (star.width - star.slot);
        for (let index = from; index < to; index += 1) {
          const star = loose[index];
          if (star.element.getAttribute("aria-pressed") !== "true" || still) continue;
          const room = star.width - star.slot;
          let goal = 0.5;
          if (pointed && room > 1) {
            // Where the others on the line have pushed this one to.
            let pushed = 0;
            for (let other = from; other < to; other += 1) if (other !== index) pushed += other > index ? loose[other].a * freed(loose[other]) : -(1 - loose[other].a) * freed(loose[other]);
            goal = clamp((pointer.x - box.left - star.left - pushed - star.slot / 2) / room);
          }
          star.a = star.g < 0.06 ? goal : mix(star.a, goal, ease(18));
        }
        let left = 0;
        let right = 0;
        for (let index = from; index < to; index += 1) right += loose[index].a * freed(loose[index]);
        for (let index = from; index < to; index += 1) {
          const star = loose[index];
          const gives = freed(star);
          right -= star.a * gives;
          const shift = right - left + gives * (star.a - 0.5);
          left += (1 - star.a) * gives;
          star.shift = Math.abs(shift) < 0.05 ? 0 : shift;
          put(star.element, "--dx", `${star.shift.toFixed(1)}px`);
        }
        from = to;
      }
    }

    // The first screen: four skills, one after the other, each added at the terminal. Its command is typed there, its tag
    // leaves the terminal and goes to every part it acts on, one after the other, and then to its place among the kept signs.
    if (first && at.fix) {
      const { stage, parts, steps } = first;
      const { p, box } = at.fix;
      const count = steps.length;
      // A little scroll before the first skill and after the last, so both ends can be read.
      const along = clamp((p - 0.06) / 0.86) * count;
      const turn = Math.min(count - 1, Math.floor(along));
      const inStep = (index: number) => clamp(along - index);
      const s = inStep(turn);
      const working = along > 0.001 && along < count;
      if (near(box) && steps.length) {
        const host = stage.getBoundingClientRect();
        /** The parts a skill goes to, in order, and how far along them its tag has got: 0 at the first, 1 at the second, and so on. */
        const route = (index: number) => {
          const keys = steps[index].stops.filter((key) => parts.has(key));
          return { keys, travel: smooth(0.38, 0.84, inStep(index)) * Math.max(0, keys.length - 1) };
        };
        const got = { m: new Map<string, number>(), t: new Map<string, number>(), ok: new Map<string, number>() };
        steps.forEach((item, index) => {
          const done = inStep(index);
          const { keys, travel } = route(index);
          // A part changes as the tag reaches it.
          const reached = (key: string) => {
            const place = keys.indexOf(key);
            return done >= 0.88 ? 1 : place <= 0 ? smooth(0.3, 0.38, done) : smooth(place - 0.3, place - 0.04, travel);
          };
          for (const [list, into] of [
            [item.marks, got.m],
            [item.fixes, got.t],
            [item.checks, got.ok],
          ] as const) {
            for (const key of list) if (parts.has(key)) into.set(key, reached(key));
          }
        });
        for (const [key, element] of parts) {
          const fixed = (got.t.get(key) ?? 0).toFixed(3);
          put(element, "--m", (got.m.get(key) ?? 0).toFixed(3));
          put(element, "--t", fixed);
          put(element, "--ok", (got.ok.get(key) ?? 0).toFixed(3));
          // The stage knows how far each part is fixed too: the picture is one part, and that it stands in the wrong place another.
          put(stage, `--t-${key}`, fixed);
        }
        if (figure) figure.fixed = Math.min(got.t.get("picture") ?? 1, got.t.get("place") ?? 1);

        const { keys: stopsOf, travel } = route(turn);
        const stops = stopsOf.map((key) => spotOf(parts.get(key) as HTMLElement, host));
        let goal = { x: host.width / 2, y: host.height / 2 };
        if (stops.length) {
          const to = Math.min(stops.length - 1, Math.floor(travel));
          const next = Math.min(stops.length - 1, to + 1);
          const part = smooth(0, 1, travel - to);
          goal = { x: mix(stops[to].x, stops[next].x, part), y: mix(stops[to].y, stops[next].y, part) };
        }
        // Out of the terminal once its command is entered, round the parts, and then to where the terminal keeps it.
        const entered = working && s >= 0.25 && s < 0.985;
        const out = working ? smooth(0.25, 0.38, s) : 0;
        const back = working ? smooth(0.88, 0.985, s) : 0;
        const by = terminal.entry(steps[turn].key);
        const start = by ? (terminal.origin(by) ?? terminal.line()) : null;
        let from: Point = { x: host.width / 2, y: host.height };
        steps.forEach((item, index) => {
          if (index !== turn || !entered || !start) {
            tag(item.element, null);
            return;
          }
          from = { x: start.x - host.left, y: start.y - host.top };
          const home = terminal.kept(item.skill) ?? start;
          const spot = { x: mix(mix(start.x, goal.x + host.left, out), home.x, back), y: mix(mix(start.y, goal.y + host.top, out), home.y, back) };
          tag(item.element, item.skill, spot, "tag", mix(0.62 + 0.38 * out + Math.sin(out * Math.PI) * 0.12, 0.4, back), Math.min(1, out * 9) * (1 - smooth(0.6, 1, back)));
          // The mascot watches the tag on its way.
          doing.aim = spot;
        });
        if (working) doing.cheer = Math.max(doing.cheer, clamp((s - 0.88) / 0.08));
        const flying = entered && out > 0.001 && back < 0.5;
        // Its path shows as a thin line of light.
        if (first.beam) {
          if (flying) {
            const path = `M${from.x.toFixed(0)} ${from.y.toFixed(0)} Q${mix(from.x, goal.x, 0.75).toFixed(0)} ${mix(from.y, goal.y, 0.15).toFixed(0)} ${goal.x.toFixed(0)} ${goal.y.toFixed(0)}`;
            if (first.beam.getAttribute("d") !== path) first.beam.setAttribute("d", path);
          }
          put(first.beam, "stroke-dashoffset", (1 - out).toFixed(4));
          put(first.beam, "opacity", flying ? (Math.min(0.7, out * 3) * (1 - back * 2)).toFixed(3) : "0");
        }
        // A ring travels with the tag, and opens a little at each part it stops at.
        if (first.pulse) {
          const stopping = 1 - Math.min(1, Math.abs(travel - Math.round(travel)) * 4);
          put(first.pulse, "translate", `calc(${goal.x.toFixed(1)}px - 50%) calc(${goal.y.toFixed(1)}px - 50%)`);
          put(first.pulse, "scale", (0.42 + stopping * 0.3 + Math.sin(time * 5) * 0.03).toFixed(3));
          put(first.pulse, "opacity", (flying ? out * 0.85 * (1 - back * 2) : 0).toFixed(3));
        }
      } else for (const item of steps) tag(item.element, null);
    } else if (figure) figure.fixed = 1;

    // The large mascot beside the text of the first screen, in both sites. It wears the suit of the photograph; under
    // the pointer a round opening shows the photograph itself, and grows while the pointer stays. Pressed, the whole
    // photograph shows. In the broken site it types the commands of its screen, each on something else.
    if (figure && portrait && !still) {
      const mine = figure;
      const box = mine.inner.getBoundingClientRect();
      const there = box.width > 0 && box.bottom > 0 && box.top < tall;
      const whole = mine.fixed >= 0.98;
      const within = pointer.x > box.left && pointer.x < box.right && pointer.y > box.top && pointer.y < box.bottom;
      const over = there && pointer.on && within && whole;
      if (there) {
        if (mine.photo) {
          const open = mine.inner.dataset.open === "1" && whole;
          mine.rest = over ? Math.min(1, mine.rest + step / 2.2) : 0;
          const goal = open ? Math.hypot(box.width, box.height) * 1.15 : over ? mix(box.height * 0.14, box.height * 0.3, mine.rest) : 0;
          const before = mine.r;
          mine.r = Math.abs(goal - mine.r) < 0.5 ? goal : mix(mine.r, goal, ease(open ? 3.5 : 7));
          if (mine.r > 0 || before > 0) {
            const spot = mine.photo.getBoundingClientRect();
            // The opening is where the pointer is (or the finger came down); opened without either, over the face.
            if (within) Object.assign(mine, { mx: pointer.x - spot.left, my: pointer.y - spot.top });
            else if (before <= 0) Object.assign(mine, { mx: box.left + box.width / 2 - spot.left, my: box.top + box.height * 0.37 - spot.top });
            put(mine.photo, "--mx", `${mine.mx.toFixed(1)}px`);
            put(mine.photo, "--my", `${mine.my.toFixed(1)}px`);
          }
          put(mine.photo, "--r", `${mine.r.toFixed(1)}px`);
          mark(mine.inner, "lens", mine.r > 0.5 ? "1" : "0");
        }
        const keys = typing && !!at.fix?.here && whole;
        mine.typing = toward(mine.typing, keys ? 1 : 0, 10);
      }
      // It is drawn while its figure is on the screen, and once before that, as soon as it can be: see where it is made.
      if (portrait.buddy && (there || !portrait.drawn)) {
        const local = (point: Point | null) => (point ? { x: point.x - box.left, y: point.y - box.top } : null);
        const drew = portrait.buddy.frame({
          time,
          // It looks at the visitor, as a portrait does; at the work while a skill is on its way; at the pointer when the pointer is on it.
          look: local(over ? pointer : there && whole && at.fix?.here ? doing.aim : null),
          aim: null,
          walk: 0,
          walked: 0,
          toss: 0,
          lob: 0,
          kick: 0,
          head: 0,
          hold: 0,
          cheer: there && whole ? doing.cheer : 0,
          fly: 0,
          lean: 0,
          climbing: 0,
          rung: 0,
          typing: mine.typing,
          device: devices[terminal.turn() % devices.length],
          spin: 0,
          outfit: portrait.suit,
          dark: html.dataset.theme === "dark",
        });
        if (drew) portrait.drawn = true;
      }
    }

    /** The skills of one job or project. Each is lit once the command that brings it has put it there; on the one now on
        the screen (mine) it is seen on its way from the terminal. Gives back how much of the job or project they have
        fixed: each one fixes its share as it lands. One that has no skill at all is fixed as its scroll goes by (bare). */
    const feed = (holder: Holder, bare: number, mine: boolean) => {
      if (!holder.tools.length) return smooth(0.2, 0.8, bare);
      let sum = 0;
      for (const tool of holder.tools) {
        const by = fixing ? terminal.entry(tool.by) : undefined;
        const f = arrival(tool, by);
        sum += smooth(0.8, 1, f);
        mark(tool.element, "on", f >= 1 ? "1" : "0");
        if (!by || !mine || f <= 0 || f >= 1) {
          tag(tool.element, null);
          continue;
        }
        // A kept skill leaves from its sign at the terminal, as that sign alone; a new one leaves the line it was typed on, as a tag with its name.
        const again = by.use.length > 0;
        const start = (again ? terminal.kept(tool.skill) : null) ?? terminal.origin(by) ?? terminal.line();
        if (!start) {
          tag(tool.element, null);
          continue;
        }
        const box = tool.element.getBoundingClientRect();
        const end = { x: again ? box.left + Math.min(box.width / 2, box.height * 0.6) : box.left + box.width / 2, y: box.top + box.height / 2 };
        // It sets off sideways and then rises (or falls) into place: a curve, not a straight line.
        const spot = { x: mix(start.x, end.x, 1 - (1 - f) ** 2.2), y: mix(start.y, end.y, f ** 1.7) };
        tag(tool.element, tool.skill, spot, again ? "sign" : "tag", again ? 0.85 + Math.sin(f * Math.PI) * 0.5 : 0.62 + 0.38 * f, Math.min(1, f * 9));
        doing.aim = spot;
        if (f > 0.86) doing.cheer = Math.max(doing.cheer, (f - 0.86) / 0.14);
      }
      return sum / holder.tools.length;
    };

    // The jobs, on a line of time: one at a time, the earliest first, the row moving sideways. In the broken site each
    // one waits, broken, for its skills. The line itself fills as the page goes along it.
    if (jobs && at.jobs) {
      const { p } = at.jobs;
      const count = jobs.items.length;
      let turn = 0;
      let pos = 0;
      let bare = 1;
      /** How far along the line of time the page is: 2.5 is half way through the third job. */
      let along = 0;
      if (fixing) {
        // Each job takes as much scroll as its skills need: first they arrive, then a pause, then on to the next.
        const spot = locate(p, jobs.items);
        const job = jobs.items[spot.at];
        turn = spot.at;
        bare = clamp((spot.u - job.from) / Math.max(0.001, job.to - job.from));
        pos = turn + (turn === count - 1 ? 0 : smooth(job.slide, 1, spot.u));
        along = turn + clamp(spot.u / Math.max(0.001, job.slide));
      } else {
        // Whole: a pause on each job, then on to the next.
        const stops = Math.max(1, count - 1);
        turn = Math.min(stops - 1, Math.floor(p * stops));
        pos = Math.min(count - 1, turn + smooth(0.35, 1, clamp(p * stops - turn)));
        along = 1 + p * stops;
      }
      put(jobs.row, "--pos", pos.toFixed(4));
      write(jobs.count, `${Math.round(pos) + 1} / ${count}`);
      const mine = fixing && at.jobs.here;
      jobs.items.forEach((job, index) => {
        put(job.element, "--l", (pos - index).toFixed(3));
        put(job.element, "--far", Math.min(1, Math.abs(pos - index)).toFixed(3));
        put(job.element, "--t", feed(job, !fixing || index < turn ? 1 : index > turn ? 0 : bare, mine && index === turn).toFixed(3));
      });
      jobs.rail.forEach((stop, index) => {
        put(stop, "--fill", clamp(along - index).toFixed(3));
        mark(stop, "now", Math.round(pos) === index ? "1" : "0");
      });
    }

    // The projects: sheets that pass by, one in front at a time. In the broken site they lie in a heap until their skills arrive.
    if (cards && at.works) {
      const { p, box } = at.works;
      const count = cards.items.length;
      // Each sheet sways a little all the time, one after the other.
      if (near(box)) cards.items.forEach((card, index) => put(card.element, "--sway", Math.cos(time * 0.9 + index * 2.06).toFixed(3)));
      let turn = 0;
      let pos = 0;
      let bare = 1;
      let rise = 1;
      if (fixing) {
        const spot = locate(p, cards.items);
        const card = cards.items[spot.at];
        turn = spot.at;
        // It is lifted out of the heap first, and then put right skill by skill.
        rise = smooth(0, card.from * 0.9, spot.u);
        bare = clamp((spot.u - card.from) / Math.max(0.001, card.to - card.from));
        pos = turn + (turn === count - 1 ? 0 : smooth(card.slide, 1, spot.u));
      } else {
        const stops = Math.max(1, count - 1);
        turn = Math.min(stops - 1, Math.floor(p * stops));
        pos = Math.min(count - 1, turn + smooth(0.3, 1, clamp(p * stops - turn)));
      }
      write(cards.count, `${Math.round(pos) + 1} / ${count}`);
      const mine = fixing && at.works.here;
      cards.items.forEach((card, index) => {
        const fixed = feed(card, !fixing || index < turn ? 1 : index > turn ? 0 : bare, mine && index === turn);
        put(card.element, "--l", (pos - index).toFixed(3));
        put(card.element, "--al", Math.abs(pos - index).toFixed(3));
        put(card.element, "--rise", (!fixing || index < turn ? 1 : index > turn ? 0 : rise).toFixed(3));
        put(card.element, "--t", fixed.toFixed(3));
        mark(card.element, "front", Math.abs(pos - index) < 0.5 && (!fixing || index < turn || (index === turn && rise > 0.5)) ? "1" : "0");
      });
    }

    // Everything checked once more, part by part: by the visitor, who holds the pointer on a part (or presses it), or by
    // the scroll. Then one line of light goes down the whole screen, and only after it the light of the working site
    // takes the screen over.
    flipped = false;
    const answers: Record<string, string> = {};
    if (!(run && at.run)) mark(root, "flooding", "0");
    if (run && at.run) {
      const { box, p } = at.run;
      const showing = box.top < tall && box.bottom > 0;
      const pinned = box.top <= 2;
      put(run.stage, "--p", p.toFixed(4));
      // Its command is typed at the same terminal as every skill before it. The parts can be checked once it is entered.
      const by = terminal.entry("run");
      const started = !by || by.go > 0;
      // Scrolled back up above it: nothing has been checked yet.
      if (p < 0.1) {
        for (const part of run.parts) Object.assign(part, { held: 0, c: 0, done: false, hand: false });
        run.swept = 0;
      }
      let all = run.parts.length > 0 && started;
      run.parts.forEach((part, index) => {
        if (!part.done && started) {
          let over = false;
          if (showing && pointer.on) {
            const spot = part.element.getBoundingClientRect();
            over = pointer.x > spot.left - 12 && pointer.x < spot.right + 12 && pointer.y > spot.top - 10 && pointer.y < spot.bottom + 10;
          }
          // The pointer has to stay on it for the check to run through; taken away early, the check is dropped.
          part.held = over ? Math.min(1, part.held + step / 0.8) : Math.max(0, part.held - step / 0.35);
          if (part.held >= 1) Object.assign(part, { done: true, hand: true });
          else if (p >= 0.28 + index * 0.1) part.done = true;
        }
        part.c = part.done ? Math.min(1, Math.max(part.c, part.held) + step / 0.6) : part.held;
        mark(part.element, "busy", part.c > 0.02 && part.c < 1 ? "1" : "0");
        put(part.element, "--c", part.c.toFixed(3));
        // As it is checked its letters are shaken, and hold.
        put(part.element, "--shake", Math.sin(part.c * Math.PI).toFixed(3));
        mark(part.element, "done", part.c >= 1 ? "1" : "0");
        if (part.c < 1) all = false;
        else if (!showing) part.held = 1;
        if (part.c > 0.7 && part.c < 1) doing.cheer = Math.max(doing.cheer, (part.c - 0.7) / 0.3);
        // The mascot looks at the part being checked.
        if (part.c > 0.02 && part.c < 1 && showing) {
          const spot = part.element.getBoundingClientRect();
          doing.aim = { x: spot.left + spot.width / 2, y: spot.top + spot.height / 2 };
        }
      });
      const checked = run.parts.filter((part) => part.c >= 1).length;
      write(run.count, String(checked));
      // The line of light. Where the visitor checked every part themselves it goes down by itself; otherwise the scroll
      // moves it, down and back up.
      const byHand = all && run.parts.every((part) => part.hand);
      if (!all) run.swept = 0;
      else if (byHand) run.swept = Math.min(1, run.swept + step / 1.7);
      const scan = all ? Math.max(run.swept, clamp((p - 0.54) / 0.26)) : 0;
      const scanning = scan > 0.001 && scan < 1;
      put(run.stage, "--scan", scan.toFixed(4));
      mark(run.stage, "scanning", scanning ? "1" : "0");
      const line = box.top + scan * Math.min(tall, box.height);
      for (const part of run.parts) {
        // A part is passed once the line has gone over it.
        let over = scan >= 1;
        if (scanning) {
          const spot = part.element.getBoundingClientRect();
          over = spot.top + spot.height / 2 < Math.max(0, box.top) + scan * tall;
        }
        mark(part.element, "passed", over ? "1" : "0");
      }
      if (scanning && showing) doing.aim = { x: wide * 0.5, y: clamp(line, 0, tall) };
      const goal = all && scan >= 1 && pinned ? 1 : 0;
      run.flood = Math.abs(goal - run.flood) < 0.004 ? goal : mix(run.flood, goal, ease(goal ? 2.6 : 8));
      const filled = run.flood;
      put(run.stage, "--flood", filled.toFixed(4));
      // The light thins out over the page (light itself by then) before the screen scrolls away, so no edge is seen.
      put(run.stage, "--after", (box.bottom < tall - 2 ? 1 : smooth(0.93, 1, p)).toFixed(4));
      // By half way the light covers the whole screen, and the page can change to the working site's colours behind it.
      flipped = filled >= 0.5 || box.bottom < tall * 0.5;
      mark(root, "flooding", filled > 0.02 && !flipped ? "1" : "0");
      answers.run = scan >= 1 ? "nothing broke" : scanning ? "scanning the whole page" : checked ? `${checked} of ${run.parts.length} still fixed` : "checking";
    }

    // The certificates: a wheel that turns with the scroll.
    if (wheel && !still) {
      const { p } = through(wheel.track, tall);
      const front = p * (wheel.items.length - 1);
      write(wheel.count, `${Math.round(front) + 1} / ${wheel.items.length}`);
      wheel.items.forEach((item, index) => {
        put(item, "--d", (index - front).toFixed(3));
        put(item, "--ad", Math.min(3, Math.abs(index - front)).toFixed(3));
        mark(item, "front", Math.abs(index - front) < 0.5 ? "1" : "0");
      });
    }
    // A certificate's picture comes to the middle of the screen, large enough to read, when it is pointed at for a
    // moment or pressed. It goes back when the pointer leaves it (if it was only pointed at), on a press, on Escape, or
    // when the page is scrolled.
    if (pop) {
      if (!still && !shown.open && shown.g < 0.02 && hover.pic && pointer.on && time - hover.at > 0.32) openPop(hover.pic, false);
      const source = shown.from?.querySelector("img") ?? null;
      if (shown.open) {
        if (Math.abs(window.scrollY - shown.scroll) > 24 || !source?.isConnected) closePop();
        else if (!shown.pinned) {
          const within = (box: DOMRect, margin: number) => pointer.x > box.left - margin && pointer.x < box.right + margin && pointer.y > box.top - margin && pointer.y < box.bottom + margin;
          shown.away = pointer.on && (within(source.getBoundingClientRect(), 12) || within(pop.pic.getBoundingClientRect(), 8)) ? 0 : shown.away + step;
          if (shown.away > 0.25) closePop();
        }
      }
      const goal = shown.open ? 1 : 0;
      if (shown.g !== goal || shown.open) {
        shown.g = still || Math.abs(goal - shown.g) < 0.004 ? goal : mix(shown.g, goal, ease(goal ? 9 : 12));
        if (source && shown.from) {
          const spot = source.getBoundingClientRect();
          const ratio = (source.naturalWidth || spot.width || 4) / (source.naturalHeight || spot.height || 3);
          const high = Math.min(tall * 0.84, Math.min(wide * 0.9, 1180) / ratio);
          const broad = high * ratio;
          const e = shown.g * shown.g * (3 - 2 * shown.g);
          put(pop.pic, "width", `${broad.toFixed(1)}px`);
          put(pop.pic, "height", `${high.toFixed(1)}px`);
          put(pop.pic, "translate", `${mix(spot.left, (wide - broad) / 2, e).toFixed(1)}px ${mix(spot.top, (tall - high) / 2, e).toFixed(1)}px`);
          put(pop.pic, "scale", `${mix(spot.width / broad, 1, e).toFixed(4)} ${mix(spot.height / high, 1, e).toFixed(4)}`);
          // The picture in the page is away while its copy is out.
          mark(shown.from, "away", shown.g > 0.01 ? "1" : "0");
        }
        put(pop.host, "--g", shown.g.toFixed(3));
        mark(pop.host, "open", shown.g > 0.01 ? "1" : "0");
        mark(pop.host, "held", shown.open ? "1" : "0");
        if (shown.g === 0) shown.from = null;
      }
    }

    // The terminal and the mascot stay with the visitor through the broken site, and leave once it works. The terminal
    // stands along the bottom of the screen; in the projects it goes up under the bar, out of the way of the heap.
    // The mascot stands beside it, and only comes in after the first screen, where it is the large figure.
    const belt = fixing && inside && !flipped;
    mark(root, "belt", belt ? "1" : "0");
    const helping = belt && (!first || !at.fix || at.fix.box.bottom < tall * 0.62);
    mark(root, "helper", helping ? "1" : "0");
    const narrow = wide < 900;
    const up = !!at.works && at.works.box.top < tall * 0.55 && at.works.box.bottom > tall * 0.45;
    terminal.draw({ step, on: belt, at: up ? "top" : "bottom", x: measure.pad, y: up ? measure.bar + 2 : tall - measure.termH - 14, narrow, answers });
    helper.frame({
      time,
      step,
      wide,
      tall,
      on: helping,
      // Its picture is made while the page rests, once the large mascot's has been (so that the two do not fall together).
      ahead: fixing && !helping && (!portrait || portrait.drawn) && time - stirred.at > 0.3,
      pointer,
      typing,
      turn: terminal.turn(),
      aim: doing.aim,
      cheer: doing.cheer,
      // Beside the terminal; where the terminal is up under the bar, in the corner under it; on a narrow screen, in the right corner.
      home: narrow ? wide : up ? measure.pad : measure.pad + measure.termW + 10,
      active: stirred.at,
      dark: html.dataset.theme !== "light",
    });

    // Dark while the openings show. Then light where the site works, and dark where it is broken until it has been fixed.
    const theme = inside && (side === "works" || flipped) ? "light" : "dark";
    if (html.dataset.theme !== theme) html.dataset.theme = theme;
  };
  frame = requestAnimationFrame(tick);

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("pointerdown", onDown);
    window.removeEventListener("keydown", onKey);
    document.removeEventListener("pointerleave", onLeave);
    root.removeEventListener("click", onClick);
    reveal.disconnect();
    opening?.dispose();
    portrait?.buddy?.dispose();
    portrait?.canvas.remove();
    terminal.dispose();
    helper.dispose();
    for (const flyer of flyers) flyer.element.remove();
    stopMagnifier();
    for (const key of ["live", "still", "stage", "side", "inside", "fixing", "belt", "helper", "flooding"]) delete root.dataset[key];
    for (const key of ["--grain", "--term-w", "--term-h", "--term-top"]) root.style.removeProperty(key);
  };
}

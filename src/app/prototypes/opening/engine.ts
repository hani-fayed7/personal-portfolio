import Matter from "matter-js";
import { animate } from "motion";
import * as THREE from "three";
import type { Font, FontData } from "three/examples/jsm/loaders/FontLoader.js";
import { makeBug, type BugLook, type BugModel } from "./bug-model";

// The mixed opening, shared by the three looks. Small bugs walk in and gnaw pieces loose
// until the page gives way and falls into a heap. A visitor can pick a piece up: its place
// lights up and a ruler counts the distance down. The bugs keep going for pieces that are in
// place, until they are caught. "Fix everything" sends a cursor after the bugs, then tips
// the page into 3D and measures every piece back into place.
//
// The HTML is always correct. Pieces are `[data-piece]`, small faults `[data-fault]`; only
// transforms move them, and every number shown is read from the page.

export type Stage = "whole" | "broken" | "catching" | "rebuilding" | "fixed";
export type Snapshot = { stage: Stage; bugs: number; caught: number[] };
export type Fault = "logo" | "label";

export type EngineOptions = {
  bugs: BugLook[];
  /** Length of a bug in pixels on a wide screen. */
  bugSize: number;
  /** Space kept free at the bottom of the stage; the heap lies on top of it. */
  floor: (stage: HTMLElement) => number;
  /** Heavy balls that fall in with the page and can be thrown at things. */
  balls?: { radius: number; texture: () => THREE.Texture }[];
  /** Draws the letters as solid 3D shapes that follow the HTML ones. */
  letters3d?: { font: () => Promise<FontData>; colors: string[]; depth: number };
  /** Where a caught bug ends up, if it stays on show. */
  tray?: (index: number) => HTMLElement | null;
  /** Which way the page tips while it is rebuilt, in degrees. */
  tilt?: { x: number; z: number };
  onChange: (snapshot: Snapshot) => void;
};

type Point = { x: number; y: number };
type Piece = {
  element: HTMLElement;
  slot: HTMLElement;
  ruler: Ruler;
  id: string;
  home: Point;
  origin: Point;
  size: { width: number; height: number };
  x: number;
  y: number;
  z: number;
  angle: number;
  shake: number;
  body: Matter.Body | null;
  flight: { stop: () => void } | null;
  /** When it last came loose or was put back, and when a visitor last threw it. */
  since: number;
  thrown: number;
  mesh: THREE.Mesh | null;
};
type Ball = { body: Matter.Body | null; mesh: THREE.Mesh; radius: number; thrown: number };
type Bug = {
  index: number;
  model: BugModel;
  job: Fault | "gnaw";
  at: Point;
  heading: number;
  steps: number;
  state: "waiting" | "walking" | "gnawing" | "holding" | "caught" | "tray" | "gone";
  prey: Piece | null;
  goal: Point;
  since: number;
  side: number;
  startled: number;
  scares: number;
  caught: { start: number; from: Point; heading: number } | null;
};
type Ruler = { set: (from: Point, to: Point, text: string, ok: boolean, opacity: number, strong?: boolean) => void; hide: () => void };

const STEP_MS = 1000 / 120;
const PERSPECTIVE = 1500;
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const inOut = (value: number) => (value < 0.5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2);
const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** An element's place in the layout relative to `root`, ignoring transforms. */
export function place(root: HTMLElement, element: HTMLElement) {
  let x = 0;
  let y = 0;
  for (let node: HTMLElement | null = element; node && node !== root; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y, width: element.offsetWidth, height: element.offsetHeight };
}

/** How far an element is drawn from where the layout puts it. */
export function drift(element: HTMLElement) {
  const value = getComputedStyle(element).transform;
  if (!value || value === "none") return { x: 0, y: 0, distance: 0, turned: 0 };
  const matrix = new DOMMatrix(value);
  const [ox, oy] = getComputedStyle(element).transformOrigin.split(" ").map(Number.parseFloat);
  const cx = element.offsetWidth / 2 - ox;
  const cy = element.offsetHeight / 2 - oy;
  const x = matrix.e + matrix.a * cx + matrix.c * cy - cx;
  const y = matrix.f + matrix.b * cx + matrix.d * cy - cy;
  return { x, y, distance: Math.hypot(x, y), turned: Math.abs((Math.atan2(matrix.b, matrix.a) * 180) / Math.PI) };
}

/** A letter's box is larger than its ink; measuring the ink makes the heap sit tight. */
function ink(element: HTMLElement) {
  const style = getComputedStyle(element);
  const context = document.createElement("canvas").getContext("2d")! as CanvasRenderingContext2D & { fontStretch?: string };
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  if (Number.parseFloat(style.fontStretch) > 112) context.fontStretch = "expanded";
  const box = context.measureText(element.textContent ?? "");
  const baseline = (element.offsetHeight - box.fontBoundingBoxAscent - box.fontBoundingBoxDescent) / 2 + box.fontBoundingBoxAscent;
  const top = baseline - box.actualBoundingBoxAscent;
  const height = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
  const width = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
  return { origin: { x: width / 2 - box.actualBoundingBoxLeft, y: top + height / 2 }, size: { width, height } };
}

function makeRuler(parent: HTMLElement): Ruler {
  const node = document.createElement("div");
  node.className = "mix-ruler";
  const bar = document.createElement("span");
  const label = document.createElement("span");
  bar.className = "mix-ruler-bar";
  label.className = "mix-ruler-label";
  node.append(bar, label);
  parent.append(node);
  return {
    set(from, to, text, ok, opacity, strong = false) {
      node.style.opacity = String(opacity);
      if (opacity <= 0) return;
      node.dataset.ok = String(ok);
      node.dataset.strong = String(strong);
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      bar.style.width = `${length}px`;
      bar.style.transform = `translate(${from.x}px, ${from.y}px) rotate(${Math.atan2(to.y - from.y, to.x - from.x)}rad)`;
      if (label.textContent !== text) label.textContent = text;
      // On the line, a little towards the place it belongs.
      const along = length < 70 ? 1 : 0.6;
      label.style.transform = `translate(${from.x + (to.x - from.x) * along}px, ${from.y + (to.y - from.y) * along - (length < 70 ? 26 : 0)}px) translate(-50%, -50%)`;
    },
    hide() {
      node.style.opacity = "0";
    },
  };
}

export async function createMix(stage: HTMLElement, options: EngineOptions) {
  await document.fonts.ready;
  let font: Font | null = null;
  if (options.letters3d) {
    const [data, { FontLoader }] = await Promise.all([options.letters3d.font(), import("three/examples/jsm/loaders/FontLoader.js")]);
    font = new FontLoader().parse(data);
  }
  const { TextGeometry } = await import("three/examples/jsm/geometries/TextGeometry.js");

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  const sheet = stage.querySelector<HTMLElement>(".mix-sheet")!;
  const overlay = document.createElement("div");
  overlay.className = "mix-rulers";
  overlay.setAttribute("aria-hidden", "true");
  sheet.append(overlay);
  const cursor = stage.querySelector<HTMLElement>(".mix-cursor")!;
  const tilt = options.tilt ?? { x: 34, z: -9 };
  const phone = () => stage.offsetWidth < 768;

  // ---- 3D ---------------------------------------------------------------------------
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.className = "mix-canvas";
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.shadowMap.enabled = !!options.letters3d;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  stage.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 50, 4000);
  camera.position.z = PERSPECTIVE;
  /** Everything lying on the page; it tips together with the HTML. */
  const world = new THREE.Group();
  scene.add(world);
  scene.add(new THREE.HemisphereLight("#ffffff", "#9aa6c4", options.letters3d ? 1.5 : 1.6));
  const sun = new THREE.DirectionalLight("#ffffff", options.letters3d ? 1.9 : 3.2);
  sun.position.set(-420, 620, 900);
  if (options.letters3d) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 7;
    sun.shadow.bias = -0.0006;
  }
  scene.add(sun, sun.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.3 }));
  if (options.letters3d) {
    ground.receiveShadow = true;
    ground.position.z = -2;
    world.add(ground);
  }

  // ---- Pieces -----------------------------------------------------------------------
  const engine = Matter.Engine.create({ enableSleeping: true, gravity: { x: 0, y: 1, scale: 0.0019 } });
  const pieces: Piece[] = [...stage.querySelectorAll<HTMLElement>("[data-piece]")]
    .filter((element) => element.offsetParent !== null)
    .map((element) => {
      const id = element.dataset.piece!;
      const letter = id.startsWith("letter") ? ink(element) : null;
      const inset = id.startsWith("intro") || id === "role" ? 0.74 : 1;
      const origin = letter?.origin ?? { x: element.offsetWidth / 2, y: element.offsetHeight / 2 };
      element.style.transformOrigin = `${origin.x}px ${origin.y}px`;
      element.style.setProperty("--ink-x", `${origin.x}px`);
      element.style.setProperty("--ink-y", `${origin.y}px`);
      // The outline of where it belongs: a copy that never moves.
      const slot = element.cloneNode(true) as HTMLElement;
      slot.removeAttribute("data-piece");
      slot.removeAttribute("href");
      slot.querySelectorAll("[data-fault]").forEach((node) => node.removeAttribute("data-fault"));
      slot.dataset.slot = id;
      slot.setAttribute("aria-hidden", "true");
      slot.inert = true;
      element.parentElement!.append(slot);
      return {
        element,
        slot,
        ruler: makeRuler(overlay),
        id,
        home: { x: 0, y: 0 },
        origin,
        size: letter?.size ?? { width: element.offsetWidth, height: element.offsetHeight * inset },
        x: 0,
        y: 0,
        z: 0,
        angle: 0,
        shake: 0,
        body: null,
        flight: null,
        since: -9,
        thrown: -9,
        mesh: null,
      };
    });
  const faultRulers: Record<Fault, Ruler> = { logo: makeRuler(overlay), label: makeRuler(overlay) };
  const faults: Record<Fault, { amount: number; spring: { stop: () => void } | null; seen: number }> = {
    logo: { amount: 0, spring: null, seen: 0 },
    label: { amount: 0, spring: null, seen: 0 },
  };
  const faultElement = (fault: Fault) => stage.querySelector<HTMLElement>(`[data-fault="${fault}"]`);

  if (font && options.letters3d) {
    const { colors, depth } = options.letters3d;
    pieces
      .filter((piece) => piece.id.startsWith("letter"))
      .forEach((piece, index) => {
        const size = Number.parseFloat(getComputedStyle(piece.element).fontSize);
        const bevel = size * 0.028;
        const geometry = new TextGeometry(piece.element.textContent ?? "", {
          font: font!,
          size,
          depth: depth * (size / 150),
          curveSegments: 14,
          bevelEnabled: true,
          bevelThickness: bevel * 1.5,
          bevelSize: bevel * 0.55,
          bevelOffset: -bevel * 0.55,
          bevelSegments: 6,
        });
        geometry.computeBoundingBox();
        const box = geometry.boundingBox!;
        // The front face lies in the plane of the page, so it matches the outline and the mouse.
        geometry.translate(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, -box.max.z);
        ground.position.z = Math.min(ground.position.z, box.min.z - box.max.z);
        const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ color: colors[index % colors.length], roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4 }));
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        world.add(mesh);
        piece.mesh = mesh;
      });
    stage.dataset.solid = "yes";
  }

  const balls: Ball[] = (options.balls ?? []).map(({ radius, texture }) => {
    const scale = phone() ? 0.62 : 1;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius * scale, 40, 28), new THREE.MeshPhysicalMaterial({ map: texture(), roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.25 }));
    mesh.visible = false;
    world.add(mesh);
    return { body: null, mesh, radius: radius * scale, thrown: -9 };
  });

  // ---- State ------------------------------------------------------------------------
  const bugs: Bug[] = [];
  let mode: Stage = "whole";
  let width = 0;
  let height = 0;
  let floor = 0;
  let clock = 0;
  let begun = -1;
  let fallen = 0;
  let gaveWay = false;
  let tipped = 0;
  let token = 0;
  let walls: Matter.Body[] = [];
  let timers: number[] = [];
  let frame = 0;
  let last = performance.now();
  let owed = 0;
  let held: { piece: Piece | null; ball: Ball | null; grip: Matter.Constraint; from: Point; moved: number; at: Point } | null = null;
  let grabbedOnce = false;
  const mouse = { x: -9999, y: -9999, moved: -9 };

  const loose = (piece: Piece) => piece.body !== null || piece.flight !== null || Math.hypot(piece.x, piece.y) > 0.5;
  const bugScale = () => (options.bugSize / 74) * (phone() ? 0.82 : 1);
  const alive = () => bugs.filter((bug) => bug.state !== "caught" && bug.state !== "tray" && bug.state !== "gone");
  const report = () => options.onChange({ stage: mode, bugs: alive().length, caught: bugs.filter((bug) => bug.state === "tray").map((bug) => bug.index) });
  const enter = (next: Stage) => {
    mode = next;
    stage.dataset.mode = next;
    report();
  };
  const toWorld = (point: Point) => ({ x: point.x - width / 2, y: height / 2 - point.y });
  const centre = (piece: Piece): Point => ({ x: piece.home.x + piece.x, y: piece.home.y + piece.y });

  const measure = () => {
    width = stage.offsetWidth;
    height = stage.offsetHeight;
    floor = height - options.floor(stage);
    for (const piece of pieces) {
      const box = place(stage, piece.element);
      piece.home = { x: box.x + piece.origin.x, y: box.y + piece.origin.y };
      Object.assign(piece.slot.style, { left: `${piece.element.offsetLeft}px`, top: `${piece.element.offsetTop}px`, width: `${piece.element.offsetWidth}px`, height: `${piece.element.offsetHeight}px` });
    }
    Matter.Composite.remove(engine.world, walls);
    const solid = { isStatic: true, friction: 0.9 };
    walls = [
      Matter.Bodies.rectangle(width / 2, floor + 150, width + 900, 300, solid),
      Matter.Bodies.rectangle(-150, height / 2, 300, height * 8, solid),
      Matter.Bodies.rectangle(width + 150, height / 2, 300, height * 8, solid),
    ];
    Matter.Composite.add(engine.world, walls);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = (360 / Math.PI) * Math.atan(height / 2 / PERSPECTIVE);
    camera.updateProjectionMatrix();
    ground.scale.set(width * 1.5, height * 1.5, 1);
    const reach = Math.max(width, height) * 0.6;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 100, far: 2600 });
    sun.shadow.camera.updateProjectionMatrix();
  };

  const paint = (piece: Piece) => {
    const tremble = piece.shake ? Math.sin(clock * 62) * piece.shake : 0;
    const still = !piece.x && !piece.y && !piece.angle && !piece.shake && !piece.z;
    piece.element.style.transform = still ? "" : `translate3d(${piece.x + tremble * 2.4}px, ${piece.y}px, ${piece.z}px) rotate(${piece.angle + tremble * 0.035}rad)`;
    const isLoose = loose(piece);
    const value = isLoose ? "yes" : "";
    if (piece.element.dataset.loose !== value) piece.element.dataset.loose = value;
    if (piece.mesh) {
      const at = toWorld(centre(piece));
      piece.mesh.position.set(at.x + tremble * 2.4, at.y, piece.z);
      const lean = isLoose ? 0 : 1;
      piece.mesh.rotation.set(-0.05 * lean + clamp((mouse.y - height / 2) / height, -0.5, 0.5) * 0.24 * lean, clamp((mouse.x - width / 2) / width, -0.5, 0.5) * 0.42 * lean, -piece.angle - tremble * 0.035);
    }
  };

  const drop = (piece: Piece, spin = (Math.random() - 0.5) * 0.08) => {
    piece.flight?.stop();
    piece.flight = null;
    piece.shake = 0;
    if (piece.body) return;
    piece.body = Matter.Bodies.rectangle(piece.home.x + piece.x, piece.home.y + piece.y, Math.max(piece.size.width, 8), Math.max(piece.size.height, 8), {
      angle: piece.angle,
      restitution: 0.2,
      friction: 0.55,
      frictionAir: 0.008,
      density: 0.0012,
      chamfer: { radius: Math.min(7, piece.size.height / 4) },
    });
    Matter.Body.setAngularVelocity(piece.body, spin);
    Matter.Composite.add(engine.world, piece.body);
    piece.since = clock;
    fallen += 1;
  };
  const lift = (piece: Piece) => {
    if (!piece.body) return;
    Matter.Composite.remove(engine.world, piece.body);
    piece.body = null;
    for (const other of pieces) if (other.body) Matter.Sleeping.set(other.body, false);
    for (const ball of balls) if (ball.body) Matter.Sleeping.set(ball.body, false);
  };
  /** Sends a piece home. `delay` in seconds; `measured` moves evenly, so a ruler can count. */
  const goHome = (piece: Piece, delay = 0, how: "spring" | "measured" | "now" = "spring") => {
    lift(piece);
    piece.flight?.stop();
    piece.flight = null;
    const from = { x: piece.x, y: piece.y, angle: Math.atan2(Math.sin(piece.angle), Math.cos(piece.angle)) };
    const set = (left: number) => {
      piece.x = from.x * left;
      piece.y = from.y * left;
      piece.angle = from.angle * left;
    };
    const land = () => {
      set(0);
      piece.flight = null;
      piece.since = clock;
    };
    if (how === "now" || (!from.x && !from.y && !from.angle)) return land();
    piece.flight = animate(1, 0, how === "spring" ? { type: "spring", duration: 0.62, bounce: 0.2, delay, onUpdate: set, onComplete: land } : { duration: 0.72, ease: [0.77, 0, 0.175, 1], delay, onUpdate: set, onComplete: land });
  };

  const pull = (fault: Fault, to: number) => {
    const state = faults[fault];
    state.spring?.stop();
    if (to === 0 && state.amount > 0.2) state.seen = clock;
    state.spring = animate(state.amount, to, { type: "spring", duration: 0.6, bounce: to ? 0.2 : 0.3, onUpdate: (value) => (state.amount = value), onComplete: () => (state.amount = to) });
  };
  const paintFaults = () => {
    const logo = faultElement("logo");
    if (logo) logo.style.transform = Math.abs(faults.logo.amount) < 0.001 ? "" : `translateY(${faults.logo.amount * 10}px)`;
    const label = faultElement("label");
    if (label) label.style.transform = Math.abs(faults.label.amount) < 0.001 ? "" : `translateX(${faults.label.amount * -15}px)`;
  };

  const giveWay = () => {
    if (gaveWay) return;
    gaveWay = true;
    stage.dataset.jolt = "yes";
    for (const piece of pieces) if (!piece.body) timers.push(window.setTimeout(() => drop(piece), 40 + Math.random() * 300));
    balls.forEach((ball, index) => {
      timers.push(
        window.setTimeout(
          () => {
            ball.body = Matter.Bodies.circle(width * (index ? 0.36 : 0.62), -ball.radius * (1.5 + index), ball.radius, { restitution: 0.42, friction: 0.5, density: 0.0034 });
            Matter.Body.setVelocity(ball.body, { x: index ? 4 : -7, y: 6 });
            Matter.Composite.add(engine.world, ball.body);
            ball.mesh.visible = true;
          },
          260 + index * 240,
        ),
      );
    });
    timers.push(window.setTimeout(() => enter("broken"), 700));
  };

  // ---- Bugs -------------------------------------------------------------------------
  const clearBugs = () => {
    for (const bug of bugs) {
      bug.model.group.removeFromParent();
      bug.model.dispose();
    }
    bugs.length = 0;
  };
  const populate = () => {
    clearBugs();
    const faultJobs: (Fault | "gnaw")[] = [];
    if (faultElement("logo")?.offsetParent) faultJobs.push("logo");
    if (faultElement("label")?.offsetParent) faultJobs.push("label");
    options.bugs.forEach((look, index) => {
      const model = makeBug(look);
      model.group.visible = false;
      world.add(model.group);
      const right = index % 2 === 0;
      bugs.push({
        index,
        model,
        job: faultJobs[index - (options.bugs.length - faultJobs.length)] ?? "gnaw",
        at: { x: right ? width + 50 : -50, y: height * (0.2 + 0.11 * index) },
        heading: right ? -Math.PI / 2 : Math.PI / 2,
        steps: index * 2,
        state: "waiting",
        prey: null,
        goal: { x: 0, y: 0 },
        since: 0,
        side: right ? 1 : -1,
        startled: -9,
        scares: 0,
        caught: null,
      });
    });
  };
  const anchor = (bug: Bug): Point & { facing: number } => {
    if (bug.job !== "gnaw") {
      const element = faultElement(bug.job)!;
      const box = place(stage, element);
      return bug.job === "logo"
        ? { x: box.x + box.width + options.bugSize * 0.36, y: box.y + box.height / 2 + faults.logo.amount * 10, facing: -Math.PI / 2 }
        : { x: box.x + box.width + options.bugSize * 0.42 - faults.label.amount * 15, y: box.y + box.height / 2, facing: -Math.PI / 2 };
    }
    const piece = bug.prey!;
    return { x: piece.home.x + piece.size.width * 0.32 * bug.side, y: piece.home.y - piece.size.height / 2 + options.bugSize * 0.1, facing: Math.PI + bug.side * 0.5 };
  };
  const hunted = (piece: Piece) => bugs.some((bug) => bug.prey === piece && (bug.state === "walking" || bug.state === "gnawing"));
  const choose = (bug: Bug) => {
    bug.prey = null;
    const opening = !gaveWay;
    // Afterwards only one bug at a time goes for a piece, and leaves fresh ones alone a while.
    const busy = bugs.some((other) => other !== bug && other.prey !== null && (other.state === "walking" || other.state === "gnawing"));
    if (opening || (!busy && mode === "broken")) {
      const ready = pieces.filter((piece) => !loose(piece) && !hunted(piece) && (opening || clock - piece.since > 2.2));
      const letters = ready.filter((piece) => piece.id.startsWith("letter"));
      const pool = opening && letters.length ? letters : ready;
      if (pool.length) bug.prey = pool[opening ? Math.floor((pool.length * (bug.index + 0.5)) / Math.max(1, options.bugs.length)) % pool.length : Math.floor(Math.random() * pool.length)];
    }
    if (!bug.prey) bug.goal = { x: width * (0.06 + Math.random() * 0.88), y: 90 + Math.random() * (floor - 130) };
    bug.state = "walking";
  };
  const catchBug = (bug: Bug, quiet = false) => {
    if (bug.state === "caught" || bug.state === "tray" || bug.state === "gone") return;
    if (bug.prey) bug.prey.shake = 0;
    bug.prey = null;
    if (bug.job !== "gnaw") pull(bug.job, 0);
    if (quiet && !options.tray) {
      bug.state = "gone";
      bug.model.group.visible = false;
    } else {
      bug.state = "caught";
      bug.caught = { start: quiet ? clock - 9 : clock, from: { ...bug.at }, heading: bug.heading };
    }
    report();
  };

  const trayPoint = (bug: Bug): Point | null => {
    const spot = options.tray?.(bug.index);
    if (!spot || spot.offsetParent === null) return null;
    const box = spot.getBoundingClientRect();
    const own = stage.getBoundingClientRect();
    return { x: box.left - own.left + box.width / 2, y: box.top - own.top + box.height / 2 };
  };
  const moveBug = (bug: Bug, seconds: number) => {
    const { group } = bug.model;
    const scale = bugScale();
    const top = options.letters3d ? 24 : 3;
    if (bug.state === "caught" && bug.caught) {
      // Flipped up towards the viewer, then to its place in the tray, or gone.
      const spot = trayPoint(bug);
      const to = spot ?? { x: bug.caught.from.x + (bug.side > 0 ? 160 : -160), y: height + 90 };
      const progress = clamp((clock - bug.caught.start) / 0.66);
      const eased = inOut(progress);
      bug.at = { x: bug.caught.from.x + (to.x - bug.caught.from.x) * eased, y: bug.caught.from.y + (to.y - bug.caught.from.y) * eased };
      const at = toWorld(bug.at);
      if (group.parent !== scene) scene.add(group);
      group.visible = true;
      group.position.set(at.x, at.y, top + Math.sin(progress * Math.PI) * 300);
      group.rotation.set(progress * Math.PI * 4, 0, -bug.caught.heading * (1 - eased));
      group.scale.setScalar(scale * (1 + Math.sin(progress * Math.PI) * 0.35));
      group.getObjectByName("shadow")!.visible = false;
      bug.model.walk(clock * 44, 0.55 * (1 - progress));
      if (progress >= 1) {
        bug.state = spot ? "tray" : "gone";
        group.visible = !!spot;
        report();
      }
      return;
    }
    if (bug.state === "tray") {
      const spot = trayPoint(bug);
      group.visible = !!spot;
      if (spot) {
        const at = toWorld(spot);
        group.position.set(at.x, at.y, 4);
      }
      return;
    }
    if (bug.state === "gone" || bug.state === "waiting") return;
    if (group.parent !== world) world.add(group);
    group.visible = true;

    // It bolts once or twice when the mouse gets close.
    if (bug.scares < 2 && clock - bug.startled > 1.4 && clock - mouse.moved < 0.12 && !held && mode === "broken" && Math.hypot(mouse.x - bug.at.x, mouse.y - bug.at.y) < 58) {
      bug.startled = clock;
      bug.scares += 1;
      if (bug.job === "gnaw") {
        const away = Math.atan2(bug.at.y - mouse.y, bug.at.x - mouse.x) + (Math.random() - 0.5);
        if (bug.prey) bug.prey.shake = 0;
        bug.prey = null;
        bug.state = "walking";
        bug.goal = { x: clamp(bug.at.x + Math.cos(away) * 190, 30, width - 30), y: clamp(bug.at.y + Math.sin(away) * 190, 70, floor - 20) };
      }
    }
    const spot = bug.job !== "gnaw" || bug.prey ? anchor(bug) : { ...bug.goal, facing: Number.NaN };
    const dx = spot.x - bug.at.x;
    const dy = spot.y - bug.at.y;
    const distance = Math.hypot(dx, dy);
    const running = clock - bug.startled < 0.7;
    const speed = !gaveWay ? 640 : running ? 430 : bug.prey ? 170 : 74;
    const travel = Math.min(distance, Math.min(speed, distance * 10 + 20) * seconds);
    if (distance > 0.01) {
      bug.at.x += (dx / distance) * travel;
      bug.at.y += (dy / distance) * travel;
    }
    const arrived = distance < 5;
    const wanted = !arrived || Number.isNaN(spot.facing) ? Math.atan2(dx, -dy) : spot.facing;
    const difference = Math.atan2(Math.sin(wanted - bug.heading), Math.cos(wanted - bug.heading));
    if (distance > 1 || !Number.isNaN(spot.facing)) bug.heading += difference * Math.min(1, seconds * 10);
    bug.steps += travel * (0.13 / scale) * 0.62 + (bug.state === "gnawing" || bug.state === "holding" ? seconds * 15 : 0);

    if (bug.state === "walking" && arrived) {
      if (bug.job !== "gnaw") {
        bug.state = "holding";
        pull(bug.job, 1);
      } else if (bug.prey) {
        bug.state = "gnawing";
        bug.since = clock;
      } else if (gaveWay) choose(bug);
    }
    if (bug.state === "gnawing" && bug.prey) {
      const bite = gaveWay ? 2.9 : 0.5;
      const progress = (clock - bug.since) / bite;
      if (loose(bug.prey)) choose(bug);
      else if (progress >= 1) {
        drop(bug.prey, bug.side * 0.05);
        if (fallen >= 3) giveWay();
        choose(bug);
      } else bug.prey.shake = 0.25 + progress * 0.9;
    }
    bug.model.walk(bug.steps, travel / Math.max(seconds, 0.001) > 12 ? 0.44 : 0.2);
    // Pulled in a little, so that at its height it still appears where it can be clicked.
    const at = toWorld(bug.at);
    const near = (PERSPECTIVE - top) / PERSPECTIVE;
    group.position.set(at.x * near, at.y * near, top);
    group.rotation.set(0.16, Math.sin(bug.steps) * 0.06 + difference * 0.3, -bug.heading);
    group.scale.setScalar(scale);
  };

  // ---- Every frame ------------------------------------------------------------------
  const drawRulers = () => {
    for (const piece of pieces) {
      const isHeld = held?.piece === piece;
      const measuring = mode === "rebuilding" && tipped > 0.02;
      piece.slot.dataset.on = isHeld ? "yes" : "";
      if (!isHeld && !measuring) {
        // For a moment after landing it says so.
        const age = clock - piece.since;
        if (mode === "broken" && !loose(piece) && age < 0.9 && gaveWay && piece.since > 0) piece.ruler.set({ x: piece.home.x, y: piece.home.y - piece.size.height / 2 + 6 }, { x: piece.home.x, y: piece.home.y - piece.size.height / 2 + 6 }, "In place", true, clamp((0.9 - age) * 4), true);
        else piece.ruler.hide();
        continue;
      }
      const at = centre(piece);
      const away = Math.hypot(piece.x, piece.y);
      const near = away < 1;
      const text = isHeld && away < catchRange() ? "Let go" : near ? "0 px" : `${Math.round(away)} px`;
      piece.ruler.set(at, piece.home, text, near || (isHeld && away < catchRange()), isHeld ? 1 : clamp(tipped * 2) * (near ? clamp(1 - (clock - piece.since) * 2.6) : 1), isHeld);
    }
    for (const fault of ["logo", "label"] as const) {
      const state = faults[fault];
      const element = faultElement(fault);
      const age = clock - state.seen;
      if (!element || age > 1.1 || !state.seen || element.closest('[data-loose="yes"]')) {
        faultRulers[fault].hide();
        continue;
      }
      const box = place(stage, element);
      const off = Math.round(Math.abs(state.amount) * (fault === "logo" ? 10 : 15));
      const edge = fault === "logo" ? { x: box.x + box.width + 34, y: box.y + box.height / 2 } : { x: box.x + box.width / 2, y: box.y - 24 };
      faultRulers[fault].set(edge, edge, off ? `${off} px off` : fault === "logo" ? "Level" : "Centred", off === 0, clamp((1.1 - age) * 3), true);
    }
  };
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const seconds = Math.min((now - last) / 1000, 0.05);
    owed = Math.min(owed + now - last, 64);
    last = now;
    clock += seconds;
    // A piece in hand turns itself upright, so it arrives the right way round.
    const carried = held?.moved && held.moved > 6 ? held.piece?.body : null;
    if (carried) {
      const turn = Math.atan2(Math.sin(carried.angle), Math.cos(carried.angle));
      Matter.Body.setAngularVelocity(carried, carried.angularVelocity * 0.7 - turn * 0.05);
    }
    if (mode !== "rebuilding") for (; owed >= STEP_MS; owed -= STEP_MS) Matter.Engine.update(engine, STEP_MS);
    for (const piece of pieces) {
      if (piece.body) {
        piece.x = piece.body.position.x - piece.home.x;
        piece.y = piece.body.position.y - piece.home.y;
        piece.angle = piece.body.angle;
      }
      piece.z = tipped * (piece.id.startsWith("letter") ? 64 : 40);
      paint(piece);
    }
    paintFaults();
    for (const ball of balls) {
      if (!ball.body) continue;
      const at = toWorld(ball.body.position);
      ball.mesh.position.set(at.x, at.y, ball.radius * 0.4);
      ball.mesh.rotation.z = -ball.body.angle;
      ball.mesh.rotation.y = ball.body.position.x / ball.radius / 3;
    }
    if (begun >= 0) {
      for (const bug of bugs) {
        if (bug.state === "waiting" && clock - begun > 1 + bug.index * 0.13) {
          if (bug.job === "gnaw") choose(bug);
          else bug.state = "walking";
        }
        moveBug(bug, seconds);
        // Something thrown at it counts as caught.
        if (bug.state !== "walking" && bug.state !== "gnawing" && bug.state !== "holding") continue;
        const hit = [...pieces, ...balls].some((thing) => {
          if (!thing.body || clock - thing.thrown > 1.6 || thing.body.speed < 7) return false;
          const reach = "radius" in thing ? thing.radius : Math.min(thing.size.width, thing.size.height) / 2;
          return Math.hypot(thing.body.position.x - bug.at.x, thing.body.position.y - bug.at.y) < reach + 16;
        });
        if (hit) catchBug(bug);
      }
    }
    world.rotation.set((-tilt.x * tipped * Math.PI) / 180, 0, (-tilt.z * tipped * Math.PI) / 180);
    world.scale.setScalar(1 - 0.16 * tipped);
    sheet.style.transform = tipped < 0.001 ? "" : `rotateX(${tilt.x * tipped}deg) rotateZ(${tilt.z * tipped}deg) scale(${1 - 0.16 * tipped})`;
    sheet.style.setProperty("--tip", tipped.toFixed(3));
    drawRulers();
    renderer.render(scene, camera);
  };

  // ---- Hands ------------------------------------------------------------------------
  const catchRange = () => (phone() ? 78 : 92);
  const point = (event: { clientX: number; clientY: number }): Point => {
    const box = stage.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const nearestBug = (at: Point, reach: number) => {
    let best: Bug | null = null;
    let close = reach;
    for (const bug of alive()) {
      if (bug.state === "waiting") continue;
      const distance = Math.hypot(bug.at.x - at.x, bug.at.y - at.y);
      if (distance < close) {
        best = bug;
        close = distance;
      }
    }
    return best;
  };
  let swallow = false;
  const onDown = (event: PointerEvent) => {
    swallow = false;
    if (event.button !== 0 || mode === "rebuilding" || (event.target as Element).closest(".mix-panel")) return;
    const at = point(event);
    const bug = nearestBug(at, event.pointerType === "mouse" ? 32 : 42);
    if (bug) {
      swallow = true;
      catchBug(bug);
      return;
    }
    const ball = balls.find((item) => item.body && Math.hypot(item.body.position.x - at.x, item.body.position.y - at.y) < item.radius) ?? null;
    const element = (event.target as Element).closest<HTMLElement>('[data-loose="yes"]');
    const piece = ball ? null : (pieces.find((item) => item.element === element && item.body) ?? null);
    const body = ball?.body ?? piece?.body;
    if (!body) return;
    event.preventDefault();
    Matter.Sleeping.set(body, false);
    const grip = Matter.Constraint.create({ pointA: at, bodyB: body, pointB: Matter.Vector.sub(at, body.position), stiffness: 0.16, damping: 0.12, length: 0 });
    Matter.Composite.add(engine.world, grip);
    held = { piece, ball, grip, from: at, moved: 0, at };
    grabbedOnce = true;
    stage.dataset.grabbed = "yes";
    stage.dataset.holding = piece ? "piece" : "ball";
  };
  const onMove = (event: PointerEvent) => {
    const at = point(event);
    if (event.pointerType === "mouse") Object.assign(mouse, at, { moved: clock });
    if (held) {
      held.moved = Math.max(held.moved, Math.hypot(at.x - held.from.x, at.y - held.from.y));
      held.at = at;
      held.grip.pointA = at;
      const body = held.piece?.body ?? held.ball?.body;
      if (body) Matter.Sleeping.set(body, false);
      return;
    }
    const over = event.target instanceof Element && stage.contains(event.target) && !event.target.closest(".mix-panel");
    const onBall = balls.some((item) => item.body && Math.hypot(item.body.position.x - at.x, item.body.position.y - at.y) < item.radius);
    stage.dataset.over = !over ? "" : nearestBug(at, 32) ? "bug" : onBall ? "ball" : "";
  };
  const onUp = () => {
    if (!held) return;
    const { piece, ball, grip, moved } = held;
    Matter.Composite.remove(engine.world, grip);
    held = null;
    stage.dataset.holding = "";
    swallow = moved > 6;
    if (ball) ball.thrown = clock;
    if (!piece) return;
    piece.thrown = clock;
    const link = piece.element.closest("a");
    // Dropped near its place, or simply clicked: it goes home by itself.
    if (Math.hypot(piece.x, piece.y) < catchRange() || (moved <= 6 && !link)) goHome(piece);
  };
  const onClick = (event: MouseEvent) => {
    if (swallow) event.preventDefault();
    swallow = false;
  };
  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("click", onClick, true);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  const resizer = new ResizeObserver(measure);
  resizer.observe(stage);
  measure();
  populate();
  frame = requestAnimationFrame(tick);

  const stopTimers = () => {
    timers.forEach((timer) => window.clearTimeout(timer));
    timers = [];
  };
  const breakAll = () => {
    if (gaveWay) return;
    giveWay();
  };
  /** Fixes the page without the show: when skipped, or when someone scrolls on. */
  const finish = (quick: boolean) => {
    token += 1;
    stopTimers();
    delete cursor.dataset.on;
    gaveWay = true;
    onUp();
    for (const bug of bugs) catchBug(bug, true);
    for (const piece of pieces) {
      piece.shake = 0;
      goHome(piece, 0, quick ? "now" : "spring");
    }
    for (const fault of ["logo", "label"] as const) {
      faults[fault].spring?.stop();
      faults[fault].amount = 0;
      faults[fault].seen = 0;
    }
    tipped = 0;
    enter("fixed");
  };

  return {
    start() {
      token += 1;
      stopTimers();
      for (const piece of pieces) {
        goHome(piece, 0, "now");
        piece.since = -9;
      }
      for (const ball of balls) {
        if (ball.body) Matter.Composite.remove(engine.world, ball.body);
        ball.body = null;
        ball.mesh.visible = false;
      }
      fallen = 0;
      gaveWay = false;
      grabbedOnce = false;
      tipped = 0;
      stage.dataset.grabbed = "";
      stage.dataset.jolt = "";
      populate();
      begun = clock;
      enter("whole");
    },
    /** The show: a cursor catches the bugs, then the page tips and is measured into place. */
    async fixAll(from: DOMRect) {
      const mine = ++token;
      breakAll();
      enter("catching");
      const own = stage.getBoundingClientRect();
      let at: Point = { x: from.left - own.left + from.width / 2, y: from.top - own.top + from.height / 2 };
      cursor.dataset.on = "yes";
      for (let bug = alive()[0]; bug && token === mine; bug = alive()[0]) {
        const prey = bug;
        const start = at;
        await animate(0, 1, {
          duration: 0.27,
          ease: [0.77, 0, 0.175, 1],
          onUpdate: (value) => {
            at = { x: start.x + (prey.at.x - start.x) * value, y: start.y + (prey.at.y - start.y) * value - Math.sin(value * Math.PI) * 26 };
            cursor.style.transform = `translate(${at.x}px, ${at.y}px)`;
          },
        });
        if (token !== mine) return;
        cursor.dataset.press = "yes";
        catchBug(prey);
        await wait(95);
        delete cursor.dataset.press;
      }
      delete cursor.dataset.on;
      await wait(260);
      if (token !== mine) return;
      onUp();
      stopTimers();
      for (const piece of pieces) lift(piece);
      enter("rebuilding");
      await animate(0, 1, { duration: 0.62, ease: [0.77, 0, 0.175, 1], onUpdate: (value) => (tipped = token === mine ? value : tipped) });
      if (token !== mine) return;
      await wait(260);
      // Gaps shrink as the page comes together, so it reads as one wave.
      let delay = 0;
      pieces.forEach((piece, index) => {
        goHome(piece, delay, "measured");
        delay += Math.max(0.03, 0.12 - index * 0.007);
      });
      await wait(delay * 1000 + 980);
      if (token !== mine) return;
      await animate(1, 0, { duration: 0.6, ease: [0.77, 0, 0.175, 1], onUpdate: (value) => (tipped = token === mine ? value : tipped) });
      if (token !== mine) return;
      tipped = 0;
      enter("fixed");
    },
    finish,
    /** Fixes one line of the list. */
    fixOne(id: string) {
      if (id === "bugs") for (const bug of alive()) catchBug(bug);
      else if (id === "logo" || id === "label") {
        const bug = bugs.find((item) => item.job === id);
        if (bug) catchBug(bug);
      } else pieces.filter((piece) => piece.id.startsWith(id)).forEach((piece, index) => goHome(piece, index * 0.05));
    },
    /** All bugs caught and every piece in place, by hand. */
    settle() {
      if (mode === "broken") enter("fixed");
    },
    /** The piece on top of the heap and its place, for the first hint. */
    hint() {
      if (grabbedOnce || mode !== "broken") return null;
      const top = pieces.filter((piece) => piece.body && piece.id.startsWith("letter")).sort((a, b) => centre(a).y - centre(b).y)[0];
      return top ? { x: clamp(centre(top).x, 66, width - 66), y: centre(top).y - top.size.height / 2 } : null;
    },
    destroy() {
      token += 1;
      stopTimers();
      cancelAnimationFrame(frame);
      resizer.disconnect();
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("click", onClick, true);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      for (const piece of pieces) {
        piece.flight?.stop();
        piece.slot.remove();
        piece.element.style.transform = "";
        piece.element.dataset.loose = "";
        if (piece.mesh) {
          piece.mesh.geometry.dispose();
          (piece.mesh.material as THREE.Material).dispose();
        }
      }
      for (const fault of ["logo", "label"] as const) faults[fault].spring?.stop();
      clearBugs();
      for (const ball of balls) {
        ball.mesh.geometry.dispose();
        (ball.mesh.material as THREE.Material).dispose();
      }
      overlay.remove();
      Matter.Engine.clear(engine);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export type Mix = NonNullable<Awaited<ReturnType<typeof createMix>>>;

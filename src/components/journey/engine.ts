import * as THREE from "three";
import { drawOverScene } from "@/components/site/magnifier-pointer";
import type { FontData } from "three/examples/jsm/loaders/FontLoader.js";
import { makeBug } from "./bug-model";
import type { Journey } from "./content";
import { makeLine, SIDES } from "./line";
import { makeKit, readPalette, type Kit, type Palette } from "./kit";
import { builders, makeLetters, type Model } from "./models";
import { makePace } from "./pace";
import { assemble, FIELD_OF_VIEW, lay, LETTER, raised, sectionAt, SHADOW, shoot, type Shot } from "./fly";

// Turns the scroll position into a place on the journey, and draws the world from there.
// The page scrolls normally; nothing here moves the scrollbar unless someone presses a link.

const { clamp, lerp, smoothstep } = THREE.MathUtils;

export type Events = {
  stop: (index: number) => void;
  bug: (state: "ran" | "caught") => void;
  /** `letters` is false when the name stays as text, because the 3D letters can't write it. */
  ready: (letters: boolean) => void;
  /** The browser took the graphics card away, or the world can't be drawn any more. */
  lost: () => void;
};
export type Running = {
  goTo: (index: number) => void;
  /** Slides the world to one side while a project is open. */
  setOpen: (open: boolean) => void;
  /** Lifts one skill tile out of the wall. */
  pick: (id: string | null) => void;
  pressBug: () => void;
  destroy: () => void;
};

export function lights(scene: THREE.Scene, palette: Palette, half: number) {
  const dark = document.documentElement.dataset.theme === "dark";
  const sky = new THREE.HemisphereLight("#ffffff", dark ? "#1b2638" : "#c9d8ea", dark ? 1.4 : 1.75);
  const sun = new THREE.DirectionalLight("#ffffff", dark ? 1.9 : 1.75);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: half * 8 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  // Without this, everything that faces the visitor would look grey.
  const front = new THREE.DirectionalLight("#ffffff", dark ? 0.7 : 1);
  front.position.set(0.25, 0.3, 1);
  scene.add(sky, sun, sun.target, front);
  return { sky, sun, front };
}

export function gridFloor(kit: Kit, palette: Palette) {
  // Blueprint paper: a fine line every unit and a stronger one every four.
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const context = canvas.getContext("2d")!;
  const paint = (colors: Palette) => {
    context.fillStyle = colors.paper;
    context.fillRect(0, 0, 512, 512);
    context.strokeStyle = colors.grid;
    for (let line = 0; line < 4; line += 1) {
      context.lineWidth = line ? 2 : 5;
      context.globalAlpha = line ? 0.7 : 1;
      context.beginPath();
      context.moveTo(line * 128 + 1, 0);
      context.lineTo(line * 128 + 1, 512);
      context.moveTo(0, line * 128 + 1);
      context.lineTo(512, line * 128 + 1);
      context.stroke();
    }
    context.globalAlpha = 1;
  };
  paint(palette);
  const texture = kit.keep(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  const size = 480;
  texture.repeat.set(size / 4, size / 4);
  const floor = new THREE.Mesh(kit.keep(new THREE.PlaneGeometry(size, size)), kit.keep(new THREE.MeshBasicMaterial({ map: texture })));
  const shade = new THREE.Mesh(floor.geometry, kit.keep(new THREE.ShadowMaterial({ opacity: 0.16, color: "#0a2a55" })));
  floor.rotation.x = shade.rotation.x = -Math.PI / 2;
  floor.position.y = -0.03;
  shade.position.y = -0.02;
  shade.receiveShadow = true;
  return { floor, shade, repaint: (colors: Palette) => { paint(colors); texture.needsUpdate = true; } };
}

export const makeRenderer = (canvas?: HTMLCanvasElement) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
};

/** Lets the browser handle a click, a key or a scroll before the next piece of work. */
const breathe = () => new Promise<void>((done) => setTimeout(done));

/**
 * Builds the world piece by piece, so the page answers in the meantime, and then runs it.
 * When `signal` stops it halfway, everything made so far is cleaned up.
 */
export async function startJourney(root: HTMLElement, canvas: HTMLCanvasElement, journey: Journey, font: FontData, narrow: boolean, signal: AbortSignal, events: Events): Promise<Running> {
  const { stops } = journey;
  const last = stops.length - 1;
  const renderer = makeRenderer(canvas);
  const kit = makeKit();
  const clear = () => {
    kit.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  const pause = async () => {
    await breathe();
    if (signal.aborted || renderer.getContext().isContextLost()) {
      clear();
      throw new Error("The 3D world was stopped before it was ready.");
    }
  };
  const builtIn = document.documentElement.dataset.theme;
  let palette = readPalette();
  kit.recolour(palette);
  const scene = new THREE.Scene();
  const background = new THREE.Color(palette.paper);
  scene.background = background;
  const fog = new THREE.Fog(palette.paper, 10, 100);
  scene.fog = fog;
  let light = lights(scene, palette, SHADOW);
  const letterSize = LETTER.size * journey.fit;
  const { letters, width, tail } = makeLetters(kit, stops[0].title, font, letterSize, LETTER.depth);
  const layout = lay(stops.length, tail, letterSize);
  await pause();

  const floor = gridFloor(kit, palette);
  scene.add(floor.floor, floor.shade);

  // The objects.
  const models: { model: Model; parts: { holder: THREE.Object3D; middle: THREE.Vector3 }[]; inner: THREE.Group; target?: Map<string, THREE.Object3D> }[] = [];
  for (const [index, stop] of stops.entries()) {
    const model: Model = builders[stop.kind](kit, stop, palette);
    const place = layout.places[index];
    model.group.position.copy(place.position);
    model.group.rotation.y = place.turn;
    const parts = model.parts.map((holder) => ({ holder, middle: new THREE.Box3().setFromObject(holder).getCenter(new THREE.Vector3()).applyMatrix4(new THREE.Matrix4().copy(model.group.matrixWorld).invert()) }));
    const inner = new THREE.Group();
    if (model.group.children.length) inner.add(...model.group.children.slice());
    model.group.add(inner);
    scene.add(model.group);
    models.push({ model, parts, inner, target: stop.kind === "skills" ? model.targets : undefined });
    await pause();
  }
  // The name.
  const sign = new THREE.Group();
  if (letters.length) sign.add(...letters);
  // Raised by the tail of the "y", on a low plinth, so no letter sinks into the ground.
  sign.position.copy(layout.places[0].position).add(new THREE.Vector3(0, raised(letterSize), 0));
  if (letters.length) sign.add(kit.box(width * 0.98, raised(letterSize), LETTER.depth * 0.7, kit.body, 0, -raised(letterSize) / 2, LETTER.depth * 0.42, 0.05));
  scene.add(sign);

  // The line. `marks` says how far along it each stop is.
  const curve = new THREE.CatmullRomCurve3(layout.path.map((point) => point.at.clone().add(new THREE.Vector3(0, 0.1, 0))), false, "centripetal");
  curve.arcLengthDivisions = 2000;
  const lengths = curve.getLengths(2000);
  const total = lengths[2000];
  const marks: number[] = [];
  layout.path.forEach((point, index) => {
    if (point.stop !== undefined) marks[point.stop] = lengths[Math.round((index / (layout.path.length - 1)) * 2000)] / total;
  });
  const segments = Math.min(1800, Math.round(total * 5));
  const section = (at: number) => sectionAt(at, marks, total, letterSize);
  await pause();
  const route = new THREE.Mesh(kit.keep(makeLine(curve, segments, section, 0.6)), kit.route);
  await pause();
  const line = new THREE.Mesh(kit.keep(makeLine(curve, segments, section)), kit.blue);
  line.castShadow = true;
  route.receiveShadow = true;
  const tip = new THREE.Mesh(kit.keep(new THREE.SphereGeometry(1, 20, 14)), kit.blue);
  scene.add(route, line, tip);

  await pause();

  // The bug.
  const look = () => ({ shell: palette.ink, skin: palette.ink, eyes: palette.accent });
  const bug = makeBug(look());
  const bugSize = 0.0066;
  bug.group.scale.setScalar(bugSize);
  scene.add(bug.group);
  const button = root.querySelector<HTMLElement>("[data-bug]");
  const note = root.querySelector<HTMLElement>("[data-bug-note]");

  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.3, 700);

  // The graphics card prepares the materials and pictures now, not all in the first frame.
  await renderer.compileAsync(scene, camera);
  await pause();
  const pictures = new Set<THREE.Texture>();
  scene.traverse((object) => {
    const material = (object as THREE.Mesh).material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[] | undefined;
    for (const each of material ? [material].flat() : []) if (each.map?.image) pictures.add(each.map);
  });
  for (const picture of pictures) {
    renderer.initTexture(picture);
    await pause();
  }
  const shot: Shot = { eye: new THREE.Vector3(), look: new THREE.Vector3(), shift: [0, 0], fog: [10, 100] };

  const sections = [...root.querySelectorAll<HTMLElement>("[data-stop]")];
  const panels = sections.map((section) => section.querySelector<HTMLElement>("[data-panel]")!);
  const spots = [...root.querySelectorAll<HTMLElement>("[data-spot]")].map((element) => {
    const stop = Number(element.dataset.spot);
    const object = models[stop].target?.get(element.dataset.spotId ?? "") ?? models[stop].inner;
    return { element, stop, object, box: new THREE.Box3() };
  });

  const size = { width: 1, height: 1, window: 1 };
  let anchors: number[] = [];
  const measure = () => {
    size.width = canvas.clientWidth || 1;
    size.height = canvas.clientHeight || 1;
    size.window = window.innerHeight;
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    // The scroll position at which each stop is "here".
    const end = document.documentElement.scrollHeight - size.window;
    anchors = sections.map((section, index) => {
      if (!index) return 0;
      const box = section.getBoundingClientRect();
      const start = box.top + window.scrollY;
      return narrow ? start - size.height - 8 : start + box.height / 2 - size.window / 2;
    });
    for (let index = 1; index < anchors.length; index += 1) anchors[index] = Math.max(anchors[index], anchors[index - 1] + 1);
    anchors[last] = Math.min(anchors[last], end);
  };
  const sharp = Math.min(window.devicePixelRatio || 1, 1.75);
  const pace = makePace(sharp);
  renderer.setPixelRatio(sharp);

  /** Where the page is on the journey: 2.5 is halfway between the third and fourth stop. */
  const position = () => {
    const y = window.scrollY;
    if (y <= 0) return 0;
    for (let index = 0; index < last; index += 1) if (y < anchors[index + 1]) return clamp(index + (y - anchors[index]) / (anchors[index + 1] - anchors[index]), 0, last);
    return last;
  };
  /** The camera rests around a stop (with a slight drift, so it never feels stuck) and travels in the middle. */
  const travel = (raw: number, from: number, to: number, drift: number) => {
    const index = Math.min(last - 1, Math.floor(raw));
    const part = raw - index;
    return index + drift * part + (1 - drift) * smoothstep(part, from, to);
  };

  const state = { along: travel(position(), 0.35, 0.65, 0.08), bug: 0, open: 0, wantOpen: 0, intro: 0, drawn: 0, caught: 0, isCaught: false, jump: -1, hiding: -1, picked: null as string | null, current: -1, walked: 0, spin: 0 };
  measure();
  state.along = travel(position(), 0.35, 0.65, 0.08);
  state.bug = state.along;

  const point = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const facing = new THREE.Vector3(1, 0, 0);
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const corner = new THREE.Vector3();
  const previous = new THREE.Vector3();
  const toScreen = (from: THREE.Vector3) => {
    corner.copy(from).project(camera);
    return { x: ((corner.x + 1) / 2) * size.width, y: ((1 - corner.y) / 2) * size.height, seen: corner.z < 1 };
  };
  const markAt = (along: number) => {
    const index = Math.min(last - 1, Math.floor(along));
    return lerp(marks[index], marks[index + 1], along - index);
  };
  const place = (element: HTMLElement, x: number, y: number) => (element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);

  let frame = 0;
  let before = performance.now();
  let clock = 0;
  let shadows = true;

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const gap = now - before;
    before = now;
    const delta = Math.min(gap / 1000, 0.05);
    clock += delta;
    // A slow computer gets a simpler picture instead of a slow page.
    const level = pace(gap);
    if (level && !level.pixels) return events.lost();
    if (level) {
      shadows = level.shadows;
      light.sun.castShadow = shadows;
      renderer.setPixelRatio(level.pixels);
    }
    const follow = (value: number, goal: number, speed: number) => goal + (value - goal) * Math.exp(-speed * delta);

    const raw = position();
    state.along = follow(state.along, travel(raw, 0.35, 0.65, 0.08), 5);
    state.intro = Math.min(1, state.intro + delta / 1.25);
    // The line leaves the "y" once that letter stands.
    state.drawn = Math.min(1, state.drawn + delta / 2.8);
    const drawn = smoothstep(state.drawn, 0.35, 1);
    tip.visible = drawn > 0;
    state.open = follow(state.open, state.wantOpen, 7);
    state.caught = follow(state.caught, state.isCaught ? 1 : 0, 9);
    const along = state.along;
    const near = Math.round(along);

    // Camera.
    shoot(layout, along, camera.aspect, narrow, shot);
    [fog.near, fog.far] = shot.fog;
    camera.position.copy(shot.eye);
    camera.lookAt(shot.look);
    const shiftX = lerp(shot.shift[0], -0.31, state.open);
    const shiftY = lerp(shot.shift[1], 0, state.open);
    camera.setViewOffset(size.width, size.height, -shiftX * size.width, shiftY * size.height, size.width, size.height);
    camera.updateMatrixWorld();

    // Light follows the view, so the shadows stay sharp where people look.
    light.sun.target.position.copy(shot.look);
    light.sun.position.copy(shot.look).add(corner.set(-0.42, 1, 0.55).multiplyScalar(SHADOW * 2.4));

    // Name: the letters rise one after another when the page opens.
    letters.forEach((letter, index) => {
      const delay = (index / letters.length) * 0.45;
      const risen = 1 - (1 - clamp((state.intro - delay) / 0.55, 0, 1)) ** 4;
      letter.position.y = -(1 - risen) * letterSize * 1.25;
      letter.visible = risen > 0;
    });

    // Objects.
    models.forEach(({ model, parts }, index) => {
      const distance = index - along;
      model.group.visible = Math.abs(distance) < 2.2;
      if (!model.group.visible || !index) return;
      assemble(parts, smoothstep(along, index - 0.62, index - 0.1));
      if (Math.abs(distance) < 0.6) {
        model.tick?.(clock, 1 - smoothstep(Math.abs(distance), 0.15, 0.6));
        model.targets?.forEach((object, id) => {
          const lifted = state.picked === id ? 1 : 0;
          object.position.z = follow(object.position.z, lifted * 0.85, 12);
          object.rotation.y = follow(object.rotation.y, lifted * -0.25, 12);
        });
      }
    });
    (models[last].model.group.userData.place as (caught: number, time: number) => void)?.(state.caught, clock);

    // The bug runs ahead of the camera and waits at the next stop.
    const base = Math.min(last - 1, Math.floor(raw));
    let goal = travel(raw, 0.08, 0.5, 0);
    if (state.hiding === base && raw - base < 0.6) goal = Math.max(goal, base + 0.5);
    else state.hiding = -1;
    if (raw < 0.02 && state.intro < 0.8 && state.hiding < 0) goal = 0;
    const step = follow(state.bug, goal, 6) - state.bug;
    state.bug += clamp(step, -2.6 * delta, 2.6 * delta) || 0;
    if (Math.abs(goal - state.bug) > 2.5) state.bug = goal - Math.sign(goal - state.bug) * 1.2;
    const mark = clamp(markAt(state.bug) * drawn, 0.0001, 1);
    curve.getPointAt(mark, point);
    curve.getPointAt(Math.min(1, mark + 0.0008), ahead);
    if (mark > 0.999) ahead.copy(point).add(facing);
    const atEnd = smoothstep(state.bug, last - 0.04, last);
    if (atEnd > 0) {
      // On the pad it runs in circles until it is caught.
      const ring = 1.25 * (1 - state.caught);
      if (!state.isCaught) state.spin += delta * 1.5;
      const middle = layout.places[last].position;
      const x = middle.x + Math.cos(state.spin) * ring;
      const z = middle.z + Math.sin(state.spin) * ring;
      point.lerp(corner.set(x, middle.y + 0.12, z), atEnd);
      ahead.lerp(corner.set(x - Math.sin(state.spin), middle.y + 0.12, z + Math.cos(state.spin)), atEnd);
    }
    line.geometry.setDrawRange(0, Math.floor(mark * segments) * SIDES * 6);
    const end = section(Math.floor(mark * segments) / segments);
    curve.getPointAt(Math.floor(mark * segments) / segments, tip.position);
    tip.scale.set(end.tall, end.tall, end.deep);
    const direction = right.copy(ahead).sub(point);
    if (direction.lengthSq() > 1e-8) {
      if (step < -0.0004) direction.negate();
      facing.lerp(direction.normalize(), 1 - Math.exp(-12 * delta)).normalize();
    }
    state.walked += point.distanceTo(previous);
    const moving = point.distanceTo(previous) / Math.max(delta, 0.001);
    previous.copy(point);
    let hop = 0;
    if (state.jump >= 0) {
      state.jump += delta / 0.55;
      hop = Math.sin(Math.min(1, state.jump) * Math.PI);
      if (state.jump >= 1) state.jump = -1;
    }
    const across = right.crossVectors(facing, up).normalize();
    basis.makeBasis(across, facing, corner.crossVectors(across, facing));
    bug.group.quaternion.setFromRotationMatrix(basis);
    bug.group.position.copy(point);
    bug.group.position.y += end.tall * (1 - atEnd) + hop * 1.3;
    bug.walk(state.walked / (bugSize * 9), clamp(moving * 0.22, 0.05, 0.6) + hop * 0.4);
    if (moving < 0.2 && !state.isCaught) bug.group.rotateZ(Math.sin(clock * 5) * 0.05);

    renderer.render(scene, camera);

    // HTML that follows the world.
    if (button) {
      const spot = toScreen(bug.group.position);
      const inside = spot.seen && spot.x > 10 && spot.x < size.width - 10 && spot.y > 70 && spot.y < size.height - 10 && state.open < 0.1;
      button.toggleAttribute("data-away", !inside);
      if (inside) place(button, spot.x, spot.y);
      if (note && inside) place(note, clamp(spot.x, 130, size.width - 130), spot.y - lerp(44, 96, state.caught));
    }
    for (const { element, stop, object, box } of spots) {
      const here = Math.abs(along - stop) < 0.16 && state.open < 0.1;
      element.toggleAttribute("data-away", !here);
      if (!here) continue;
      box.setFromObject(object);
      let [left, top, bottom, side] = [Infinity, Infinity, -Infinity, -Infinity];
      for (let index = 0; index < 8; index += 1) {
        const spot = toScreen(ahead.set(index & 1 ? box.max.x : box.min.x, index & 2 ? box.max.y : box.min.y, index & 4 ? box.max.z : box.min.z));
        left = Math.min(left, spot.x);
        side = Math.max(side, spot.x);
        top = Math.min(top, spot.y);
        bottom = Math.max(bottom, spot.y);
      }
      place(element, left, top);
      element.style.width = `${Math.round(side - left)}px`;
      element.style.height = `${Math.round(bottom - top)}px`;
    }
    if (!narrow) {
      // The opening text is gone before it would slide over the name.
      const opacity = 1 - smoothstep(raw, 0.02, 0.13);
      panels[0].style.opacity = opacity.toFixed(3);
      panels[0].style.pointerEvents = opacity > 0.4 ? "" : "none";
    }
    if (near !== state.current) {
      state.current = near;
      events.stop(near);
    }
    drawOverScene(canvas);
  };

  const goTo = (index: number) => {
    const from = position();
    // A long way: start close to the goal, so nobody is flung through the whole world.
    if (Math.abs(index - from) > 2.2) {
      state.along = index - Math.sign(index - from) * 0.9;
      state.bug = state.along;
      canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
      window.scrollTo({ top: anchors[index], behavior: "instant" });
    } else window.scrollTo({ top: anchors[index], behavior: "smooth" });
  };
  const pressBug = () => {
    if (state.isCaught) return;
    if (state.bug > last - 0.05 && state.along > last - 0.3) {
      state.isCaught = true;
      bug.recolour({ shell: palette.accent, skin: palette.accent, eyes: palette.paper });
      events.bug("caught");
      return;
    }
    state.jump = 0;
    state.hiding = Math.min(last - 1, Math.floor(position()));
    events.bug("ran");
  };

  const onLost = () => events.lost();
  const onVisible = () => {
    cancelAnimationFrame(frame);
    if (document.visibilityState !== "visible") return;
    before = performance.now();
    frame = requestAnimationFrame(draw);
  };
  const repaint = () => {
    palette = readPalette();
    kit.recolour(palette);
    background.set(palette.paper);
    fog.color.set(palette.paper);
    floor.repaint(palette);
    models.forEach(({ model }) => model.repaint?.(palette));
    bug.recolour(state.isCaught ? { shell: palette.accent, skin: palette.accent, eyes: palette.paper } : look());
    scene.remove(light.sky, light.sun, light.sun.target, light.front);
    light.sun.dispose();
    light = lights(scene, palette, SHADOW);
    light.sun.castShadow = shadows;
  };
  const theme = new MutationObserver(repaint);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const sizes = new ResizeObserver(measure);
  sizes.observe(root);
  sizes.observe(canvas);
  document.addEventListener("visibilitychange", onVisible);
  canvas.addEventListener("webglcontextlost", onLost);
  if (document.documentElement.dataset.theme !== builtIn) repaint();
  onVisible();
  events.ready(letters.length > 0);

  return {
    goTo,
    pressBug,
    setOpen(open) {
      state.wantOpen = open ? 1 : 0;
    },
    pick(id) {
      state.picked = id;
    },
    destroy() {
      cancelAnimationFrame(frame);
      theme.disconnect();
      sizes.disconnect();
      document.removeEventListener("visibilitychange", onVisible);
      canvas.removeEventListener("webglcontextlost", onLost);
      // The page stays, as the still version or hidden behind another page: nothing in it may stay faded.
      panels[0].removeAttribute("style");
      bug.dispose();
      light.sun.dispose();
      clear();
    },
  };
}

import * as THREE from "three";
import { makeMascot, OUTFITS, type Device } from "./mascot";

export { DEVICES } from "./mascot";
export type { Device } from "./mascot";

// The mascot, alone in a small canvas of its own: the one who adds the skills in the broken
// site. Here it enters each skill's command (on a keyboard, a phone, a joystick, one large
// button or a microphone), watches the work being done, walks along the bottom of the screen,
// and holds the magnifier up when it has taken it from the pointer. It can go after the
// pointer on a jetpack, up a ladder or under balloons, fish for it with a rod or pull it in
// with a magnet, bring a net down on a bug, be picked up, and come down under a parachute.
// Pressed, it turns round once and comes back in its next outfit.
// The page draws what is outside the figure (the ladder, the balloons, the canopy, the
// fishing line, the bug) from the points this gives back.

type Point = { x: number; y: number };
export type BuddyInput = {
  time: number;
  /** Where to look, and where to turn the body to, in pixels from the canvas's top left corner. Null is straight ahead. */
  look: Point | null;
  aim: Point | null;
  /** Walking: -1 to the left, 1 to the right, 0 standing. And how far it has walked in all, in pixels. */
  walk: number;
  walked: number;
  /** The ways of sending a skill off, each from 0 (not begun) to 1 (over): overarm, underarm, a kick, off the head. */
  toss: number;
  lob: number;
  kick: number;
  head: number;
  /** 0 to 1: holding the magnifier up. */
  hold: number;
  /** 0 to 1: pleased. */
  cheer: number;
  /** 0 to 1: flying with the jetpack. lean is how hard it flies sideways, from -1 (left) to 1 (right). */
  fly: number;
  lean: number;
  /** 0 to 1: on a ladder, its back to the visitor. rung grows as it climbs. */
  climbing: number;
  rung: number;
  /** 0 to 1: typing a skill's command in. */
  typing: number;
  /** 0 to 1: turning round once, to change its outfit. And which outfit it wears, counted from 0. */
  spin: number;
  outfit: number;
  /** What it types on, while typing is above 0: a keyboard (the default), a phone, a joystick, one large button, a microphone. */
  device?: Device;
  /** 0 to 1: going up under a bunch of balloons, one hand up at their strings. The page draws the balloons, from `up`. */
  float?: number;
  /** 0 to 1: holding a fishing rod up and out to the side `aim` is on, higher the higher `aim` is. The page draws the line, from `tip`. */
  rod?: number;
  /** 0 to 1: holding a large magnet out toward `aim`. It turns to that side. */
  magnet?: number;
  /** One swing of its net, from 0 (not begun) to 1 (over): raised, brought down in front of it, lifted again.
      It turns to the side `aim` is on when the swing starts. The hoop is down from 0.4 to 0.66. */
  net?: number;
  /** 0 to 1: picked up by the visitor: it dangles. sway is how hard it is swung, from -1 to 1:
      at 1 its feet trail to the left, as when it is carried to the right. */
  held?: number;
  sway?: number;
  /** 0 to 1: coming down under a parachute, a hand up at each strap. The page draws the canopy, from `hands`. */
  chute?: number;
  /** False where the page behind it is light. Dark is the default. */
  dark?: boolean;
  /** True to draw the outline it used to have. */
  outline?: boolean;
};
/** Where each way of sending a skill off starts, and where the magnifier's glass is, in pixels from the canvas's top left corner. */
export type BuddyPoints = {
  toss: Point;
  lob: Point;
  kick: Point;
  head: Point;
  lens: Point & { r: number };
  /** The hand that is up at the balloons' strings (its left one, on the right of the picture). */
  up: Point;
  /** The two hands at the parachute's straps: the one on the left of the picture, then the one on the right. */
  hands: [Point, Point];
  /** The end of the fishing rod. */
  tip: Point;
  /** The middle of the net's hoop where it comes down, and how wide the hoop is. Before a swing and until the hoop
      is down, this is where it will come down on the side `aim` is on: stand so that the bug is there. From then
      until the net is put away, it is where the hoop is. */
  hoop: Point & { r: number };
};
/** frame gives nothing back, and draws nothing, while the canvas has no size and until the graphics card is ready to draw the figure. */
export type Buddy = { frame: (input: BuddyInput) => BuddyPoints | null; dispose: () => void };
/** high: how much of the scene's height the canvas shows (the figure is about 1.37 tall with its hair). The small helper
    leaves room above itself for a raised arm and a hop; a large standing figure needs less (1.5 leaves a little air). */
export type BuddyOptions = { high?: number };

const FOV = 34;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};
/** The two pages it stands on: the broken site is dark, the working one light. */
const PAGE = {
  dark: { paper: "#07070a", ink: "#f3f3f1", accent: "#5ab0ff" },
  light: { paper: "#f6f6f3", ink: "#0b0b0c", accent: "#0068c9" },
};
/** How far round it turns to use its net or its magnet: nearly side on. */
const ASIDE = 1.05;
/** How near the sides of its picture its head, and what it holds, may come: in pixels. */
const EDGE = 3;

function makeStage() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#ffffff", "#77777f", 1.25));
  const sun = new THREE.DirectionalLight("#ffffff", 1.9);
  sun.position.set(-7, 11, 13);
  scene.add(sun);
  return { scene, camera: new THREE.PerspectiveCamera(FOV, 1, 0.1, 50) };
}

/** Has the graphics card build what the figure is drawn with (everything it can wear or hold, shown or not) ahead of the
    first drawing: built at the first drawing instead, it holds the whole page up for a moment. Where the browser can
    build on the side, nothing waits for it. Gives back a way to ask whether it is over. */
function prepare(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  let ready = false;
  const go = () => {
    ready = true;
  };
  try {
    renderer.compileAsync(scene, camera).then(go, go);
  } catch {
    go();
  }
  return () => ready;
}

/** Points the camera at the whole figure, standing on the picture's bottom edge, with `high` of the scene in view.
    Gives back how much of the scene one pixel of a picture `tall` pixels high shows. */
function frameUp(camera: THREE.PerspectiveCamera, aspect: number, high: number, tall: number) {
  const far = Math.max(high / 2 / TAN, 1 / 2 / (TAN * aspect));
  camera.aspect = aspect;
  camera.position.set(0, far * TAN - 0.012, far);
  camera.lookAt(0, far * TAN - 0.012, 0);
  camera.updateProjectionMatrix();
  return (2 * TAN * far) / tall;
}

/** One figure and what is eased from frame to frame, apart from the canvas that draws it. */
function makeFigure() {
  const mascot = makeMascot();
  mascot.setOutfit(OUTFITS[0]);
  let outfit = 0;
  let dark: boolean | null = null;
  /** Which side it turns to for its net, its magnet and its rod: the side `aim` is on. A net or a magnet keeps its side while it is in use. */
  let side = 1;
  /** Whether the net's hoop is out and has come down: before that, `hoop` is where it will come down. */
  let down = false;
  /** Eased, so that the head and the body never snap round. */
  const now = { body: 0, yaw: 0, pitch: 0, lift: 0.9, time: -1 };
  const spot = new THREE.Vector3();
  const edge = new THREE.Vector3();
  const landing = new THREE.Vector3();
  /** Moves it sideways, as little as it takes, so that its head and what it holds stay inside its picture: leaning
      into a turn on its jetpack, or reaching out with its net, it would otherwise be cut off at the picture's edge. */
  const fit = (wide: number, tall: number, unit: number) => {
    const group = mascot.group;
    group.position.x = 0;
    group.updateMatrixWorld(true);
    // The camera stands on the middle line, this far back: what is nearer to it is drawn larger.
    const back = (tall * unit) / 2 / TAN;
    let left = 0;
    let right = 0;
    for (const part of mascot.bulk) {
      if (!part.on()) continue;
      const world = part.at.matrixWorld.elements;
      const reach = part.reach * Math.hypot(world[0], world[1], world[2]);
      const scale = back / Math.max(0.5, back - world[14]) / unit;
      left = Math.min(left, (world[12] - reach) * scale);
      right = Math.max(right, (world[12] + reach) * scale);
    }
    // How far it may move to the right: at least `low` (to bring its left side in) and at most `high` (to keep its right
    // side in). It moves as little as that allows; too wide for its picture, it stands in the middle of it.
    const room = wide / 2 - EDGE;
    const low = -room - left;
    const high = room - right;
    group.position.x = (low > high ? (low + high) / 2 : Math.min(high, Math.max(low, 0))) * unit;
  };

  return {
    group: mascot.group,
    /** Puts it in its pose for this moment. wide and tall: the size of its picture in CSS pixels. unit: how much of the scene one of them shows. */
    pose(input: BuddyInput, wide: number, tall: number, unit: number) {
      const onDark = input.dark !== false;
      if (onDark !== dark) {
        dark = onDark;
        mascot.setColours(onDark ? PAGE.dark : PAGE.light);
      }
      mascot.setOutline(input.outline ? 1.6 * unit : 0);
      if (input.outfit !== outfit) {
        outfit = input.outfit;
        mascot.setOutfit(OUTFITS[((outfit % OUTFITS.length) + OUTFITS.length) % OUTFITS.length]);
      }

      // Where a point on the screen is, as angles from the head. The figure is small, so the
      // screen is treated as lying a little behind it: the head then turns clearly, never fully sideways.
      const depth = wide * 1.8;
      const face = { x: wide / 2, y: tall * 0.5 };
      const angle = (to: Point | null) => (to ? { yaw: Math.atan2(to.x - face.x, depth), pitch: Math.atan2(to.y - face.y, depth * 1.6) } : { yaw: 0, pitch: 0 });
      const look = angle(input.look);
      const aim = angle(input.aim);
      const net = input.net ?? 0;
      const magnet = input.magnet ?? 0;
      const swinging = net > 0 && net < 1;
      if (!swinging && magnet < 0.02 && input.aim && Math.abs(input.aim.x - face.x) > 6) side = input.aim.x < face.x ? -1 : 1;
      // The body faces where it walks or flies; standing, where it sends a skill, or half way to where it looks.
      // For its net and its magnet it turns nearly side on, and for its rod most of the way, so that the rod stands clear of it.
      // In the air under something, or picked up, it faces the visitor.
      // On a ladder it has its back to the visitor.
      const aside = Math.max(magnet, swinging ? smooth(0, 0.08, net) * (1 - smooth(0.9, 1, net)) : 0);
      const loose = Math.max(input.float ?? 0, input.chute ?? 0, input.held ?? 0);
      const facing = input.fly > 0.3 ? input.lean * 0.95 : input.walk ? input.walk * 1.05 : input.aim ? clamp(aim.yaw * 0.85, -0.95, 0.95) : clamp(look.yaw * 0.45, -0.6, 0.6);
      const front = mix(mix(mix(facing, side * 0.9, input.rod ?? 0), side * ASIDE, aside), 0, loose);
      const body = front + (Math.PI - front) * input.climbing;
      const step = now.time < 0 ? 1 : 1 - Math.exp(-clamp(input.time - now.time, 0.001, 0.05) * 9);
      now.time = input.time;
      now.body += (body - now.body) * step;
      // The head turns to what it looks at, and tips only a little: it never throws its head back, however high the pointer is.
      now.yaw += (clamp(look.yaw - now.body, -0.85, 0.85) * (1 - input.climbing) - now.yaw) * step;
      now.pitch += (clamp(look.pitch * 0.55, -0.16, 0.34) * (1 - input.climbing) - 0.16 * input.climbing - now.pitch) * step;
      // How high the rod or the magnet points: at what `aim` is, as an angle above level.
      const lift = input.aim ? Math.atan2(face.y - input.aim.y, Math.max(12, Math.abs(input.aim.x - face.x))) : 0.9;
      now.lift += (lift - now.lift) * step;

      // Off the head: a hop, and a nod as the skill leaves.
      const headed = input.head > 0 && input.head < 0.45 ? Math.sin((input.head / 0.45) * Math.PI) : 0;
      const pose = {
        phase: input.walked / Math.max(1, tall * 0.085),
        stride: Math.abs(input.walk),
        raise: input.hold,
        wave: 0,
        yaw: now.yaw,
        pitch: now.pitch - headed * 0.35,
        hop: headed * 0.15 + Math.sin(input.cheer * Math.PI) * 0.07 + input.fly * 0.26 + Math.sin(input.spin * Math.PI) * 0.09,
        time: input.time,
        toss: input.toss,
        lob: input.lob,
        kick: input.kick,
        fly: input.fly,
        lean: input.lean,
        climbing: input.climbing,
        rung: input.rung,
        typing: input.typing,
        device: input.device,
        float: input.float,
        rod: input.rod,
        magnet,
        lift: now.lift,
        net,
        side,
        held: input.held,
        sway: input.sway,
        chute: input.chute,
      };
      // Where the hoop will come down: where it is in the same pose with the net down.
      down = net >= 0.4 && net < 0.92;
      if (!down) {
        mascot.group.rotation.y = side * ASIDE;
        mascot.pose({ ...pose, net: 0.5 });
        fit(wide, tall, unit);
        landing.setFromMatrixPosition(mascot.anchors.hoop.matrixWorld);
        landing.x += mascot.group.position.x;
      }
      // It turns round once, quickest in the middle of the turn.
      const turned = input.spin * input.spin * (3 - 2 * input.spin);
      mascot.group.rotation.y = now.body + turned * Math.PI * 2;
      mascot.pose(pose);
      // The figure is small here: the magnifier it holds is drawn larger than life, so that it reads.
      mascot.lens.parent?.scale.multiplyScalar(1.5);
      fit(wide, tall, unit);
    },
    /** Where its points are in its picture, once it has been drawn. */
    points(camera: THREE.Camera, wide: number, tall: number): BuddyPoints {
      const flat = (): Point => {
        spot.project(camera);
        return { x: ((spot.x + 1) / 2) * wide, y: ((1 - spot.y) / 2) * tall };
      };
      const at = (object: THREE.Object3D) => {
        spot.setFromMatrixPosition(object.matrixWorld);
        return flat();
      };
      /** How wide something of this size is in the picture, at the place last asked about. */
      const across = (from: Point, size: number) => {
        edge.x += size;
        edge.project(camera);
        return Math.abs(((edge.x + 1) / 2) * wide - from.x);
      };
      edge.setFromMatrixPosition(mascot.lens.matrixWorld);
      const lens = at(mascot.lens);
      const glass = across(lens, 0.135 * (mascot.lens.parent?.scale.x ?? 1));
      if (down) spot.setFromMatrixPosition(mascot.anchors.hoop.matrixWorld);
      else spot.copy(landing);
      edge.copy(spot);
      const hoop = flat();
      return {
        toss: at(mascot.anchors.toss),
        lob: at(mascot.anchors.lob),
        kick: at(mascot.anchors.kick),
        head: at(mascot.anchors.head),
        lens: { ...lens, r: glass },
        up: at(mascot.anchors.left),
        hands: [at(mascot.anchors.right), at(mascot.anchors.left)],
        tip: at(mascot.anchors.tip),
        hoop: { ...hoop, r: across(hoop, mascot.hoop) },
      };
    },
    dispose() {
      mascot.dispose();
    },
  };
}

export function makeBuddy(canvas: HTMLCanvasElement, options: BuddyOptions = {}): Buddy {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  const { scene, camera } = makeStage();
  const figure = makeFigure();
  scene.add(figure.group);
  const ready = prepare(renderer, scene, camera);
  const drawn = { w: 0, h: 0 };

  return {
    frame(input) {
      if (!ready()) return null;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const wide = canvas.clientWidth;
      const tall = canvas.clientHeight;
      const w = Math.round(wide * ratio);
      const h = Math.round(tall * ratio);
      if (!w || !h) return null;
      if (w !== drawn.w || h !== drawn.h) {
        drawn.w = w;
        drawn.h = h;
        renderer.setSize(w, h, false);
      }
      // The whole figure, standing on the canvas's bottom edge, with room above for a raised arm and a hop,
      // and for it to lift a little when it flies, so that its flames show under its feet.
      const unit = frameUp(camera, w / h, options.high ?? 1.95, tall);
      figure.pose(input, wide, tall, unit);
      renderer.render(scene, camera);
      return figure.points(camera, wide, tall);
    },
    dispose() {
      figure.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

/** For the lab page: many figures drawn by one canvas, each in a box of its own (a browser allows only a few canvases
    like this one at a time). A box is in CSS pixels from the canvas's top left corner; one that is out of view is left out. */
export type GalleryCell = { box: { x: number; y: number; w: number; h: number }; input: BuddyInput; high?: number };
export type Gallery = { frame: (cells: GalleryCell[]) => (BuddyPoints | null)[]; dispose: () => void };

export function makeGallery(canvas: HTMLCanvasElement): Gallery {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const { scene, camera } = makeStage();
  // The first figure is made at once: what it is drawn with is what all of them are drawn with, and is built ahead.
  const figures: ReturnType<typeof makeFigure>[] = [makeFigure()];
  scene.add(figures[0].group);
  const ready = prepare(renderer, scene, camera);
  scene.remove(figures[0].group);
  const drawn = { w: 0, h: 0, ratio: 0 };

  return {
    frame(cells) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const wide = canvas.clientWidth;
      const tall = canvas.clientHeight;
      if (!wide || !tall || !ready()) return cells.map(() => null);
      if (wide !== drawn.w || tall !== drawn.h || ratio !== drawn.ratio) {
        Object.assign(drawn, { w: wide, h: tall, ratio });
        renderer.setPixelRatio(ratio);
        renderer.setSize(wide, tall, false);
      }
      renderer.setScissorTest(false);
      renderer.clear();
      renderer.setScissorTest(true);
      return cells.map((cell, index) => {
        const { x, y, w, h } = cell.box;
        if (w < 1 || h < 1 || x + w < 0 || x > wide || y + h < 0 || y > tall) return null;
        const figure = (figures[index] ??= makeFigure());
        const unit = frameUp(camera, w / h, cell.high ?? 1.95, h);
        figure.pose(cell.input, w, h, unit);
        renderer.setViewport(x, tall - y - h, w, h);
        renderer.setScissor(x, tall - y - h, w, h);
        scene.add(figure.group);
        renderer.render(scene, camera);
        const points = figure.points(camera, w, h);
        scene.remove(figure.group);
        return points;
      });
    },
    dispose() {
      for (const figure of figures) figure?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

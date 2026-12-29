import * as THREE from "three";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { FontLoader, type FontData } from "three/examples/jsm/loaders/FontLoader.js";
import { makeBug } from "@/components/journey/bug-model";
import { measureName } from "@/components/journey/name";
import { makeMascot } from "./mascot";
import { BEATS, clamp, mix, smooth, type Colours, type Glass, type Look, type Stage, type StageFrame } from "./types";

// The prototype's 3D: the name as tall, heavy letters on a dotted floor, one letter leaning with
// a beetle on it, and the mascot who walks up to it and raises a magnifier. The letters are
// drawn hard: flat bright fronts, darker sides. The same mascot is also drawn alone into small
// canvases in the page (its "windows"). One renderer does both.

const WIDE = 31; // how wide the whole name is
const MASCOT = 1.35; // the mascot is about 1.6 tall beside letters about 4 tall
const FOV = 34;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const FLOOR = { step: 1.25, x: 52, z: 30 };
const LEAN = -0.17; // how far the wrong letter leans, in radians

type Shot = { x: number; y: number; z: number; far: number; yaw: number; pitch: number };
const blend = (from: Shot, to: Shot, amount: number): Shot => ({
  x: mix(from.x, to.x, amount),
  y: mix(from.y, to.y, amount),
  z: mix(from.z, to.z, amount),
  far: mix(from.far, to.far, amount),
  yaw: mix(from.yaw, to.yaw, amount),
  pitch: mix(from.pitch, to.pitch, amount),
});

/** A round dot, so the floor's points are not squares. */
function dot() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "#ffffff";
    context.beginPath();
    context.arc(16, 16, 13, 0, Math.PI * 2);
    context.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

export function makeStage(name: string, font: FontData): Stage {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const fog = new THREE.Fog("#000000", 40, 110);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  scene.add(new THREE.HemisphereLight("#ffffff", "#77777f", 1.25));
  const sun = new THREE.DirectionalLight("#ffffff", 1.9);
  sun.position.set(-7, 11, 13);
  scene.add(sun);
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  // The name. Letters the font lacks are left out; the page still shows the name as text.
  const set = new THREE.Group();
  scene.add(set);
  const face = new FontLoader().parse(font);
  const size = clamp(WIDE / Math.max(0.1, measureName(name, font).width), 2.4, 5.5);
  const depth = size * 0.36;
  const scale = size / face.data.resolution;
  const total = measureName(name, font).width * size;
  const walkZ = depth / 2 + 1.5;
  // Shaded look: flat fronts in ink, sides that take the light. Line look: paper with drawn edges.
  const front = keep(new THREE.MeshBasicMaterial());
  const frontOff = keep(new THREE.MeshBasicMaterial());
  const sides = keep(new THREE.MeshStandardMaterial({ roughness: 0.95 }));
  const sidesOff = keep(new THREE.MeshStandardMaterial({ roughness: 0.95 }));
  const fill = keep(new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  const stroke = keep(new LineMaterial({ linewidth: 1.8 }));
  const strokeOff = keep(new LineMaterial({ linewidth: 2.6 }));
  const letters: { mesh: THREE.Mesh; edges: LineSegments2; x: number; width: number }[] = [];
  let x = -total / 2;
  for (const letter of name) {
    const glyph = face.data.glyphs[letter];
    if (glyph && letter.trim()) {
      const geometry = keep(new TextGeometry(letter, { font: face, size, depth, curveSegments: 10, bevelEnabled: false }));
      const mesh = new THREE.Mesh(geometry, [front, sides]);
      mesh.position.set(x, 0, -depth / 2);
      const edges = new LineSegments2(keep(new LineSegmentsGeometry().fromEdgesGeometry(keep(new THREE.EdgesGeometry(geometry, 28)))), stroke);
      mesh.add(edges);
      set.add(mesh);
      letters.push({ mesh, edges, x, width: glyph.ha * scale });
    }
    x += (glyph ? glyph.ha : 800) * scale;
  }
  // The letter that is wrong: the last "y", or the last letter of a name without one.
  const typed = [...name].filter((letter) => face.data.glyphs[letter] && letter.trim());
  const lastY = typed.map((letter) => letter.toLowerCase()).lastIndexOf("y");
  const off = letters[lastY < 0 ? typed.length - 1 : lastY] ?? null;
  if (off) {
    // It leans, and stands on its lowest point so that nothing sinks into the floor.
    const spots = off.mesh.geometry.getAttribute("position");
    let lowest = 0;
    for (let index = 0; index < spots.count; index += 1) lowest = Math.min(lowest, spots.getX(index) * Math.sin(LEAN) + spots.getY(index) * Math.cos(LEAN));
    off.mesh.rotation.z = LEAN;
    off.mesh.position.y = -lowest;
    off.edges.material = strokeOff;
  }
  const offX = off ? off.x : 0;

  // The beetle clings to the front of that letter.
  const bug = makeBug({ shell: "#0068c9", skin: "#15151a", eyes: "#ffffff" });
  bug.group.scale.setScalar(0.0125);
  const bugHome = new THREE.Vector3(offX + (off?.width ?? 2) * 0.6, (off?.mesh.position.y ?? 0) + size * 0.5, depth / 2 + 0.03);
  set.add(bug.group);

  // The floor: dots that bulge around the pointer, like the page's background.
  const flat: number[] = [];
  for (let at = -FLOOR.x; at <= FLOOR.x; at += FLOOR.step) for (let z = -FLOOR.z; z <= FLOOR.z; z += FLOOR.step) flat.push(at, z);
  const bent = new Float32Array((flat.length / 2) * 3);
  const floorShape = keep(new THREE.BufferGeometry());
  const floorSpots = new THREE.BufferAttribute(bent, 3);
  floorShape.setAttribute("position", floorSpots);
  const round = keep(dot());
  const floorSkin = keep(new THREE.PointsMaterial({ size: 0.1, sizeAttenuation: true, map: round, alphaTest: 0.5, transparent: true }));
  const floor = new THREE.Points(floorShape, floorSkin);
  floor.frustumCulled = false;
  set.add(floor);
  const bulge = { x: 0, z: 0, power: 0, drawn: "" };
  const bendFloor = () => {
    const key = `${bulge.x.toFixed(2)} ${bulge.z.toFixed(2)} ${bulge.power.toFixed(3)}`;
    if (key === bulge.drawn) return;
    bulge.drawn = key;
    for (let from = 0, to = 0; from < flat.length; from += 2, to += 3) {
      const dx = flat[from] - bulge.x;
      const dz = flat[from + 1] - bulge.z;
      const push = 1 + bulge.power * Math.exp(-(dx * dx + dz * dz) / 16);
      bent[to] = bulge.x + dx * push;
      bent[to + 1] = 0;
      bent[to + 2] = bulge.z + dz * push;
    }
    floorSpots.needsUpdate = true;
  };

  const mascot = makeMascot();
  mascot.group.scale.setScalar(MASCOT);
  scene.add(mascot.group);
  // A soft patch under the mascot's feet.
  const patchSkin = keep(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthWrite: false }));
  const patch = new THREE.Mesh(keep(new THREE.CircleGeometry(0.36, 28)), patchSkin);
  patch.rotation.x = -Math.PI / 2;
  patch.position.y = 0.012;
  mascot.group.add(patch);

  const tints = { ink: new THREE.Color(), paper: new THREE.Color(), accent: new THREE.Color(), side: new THREE.Color(), sideOff: new THREE.Color() };
  const drawn = { w: 0, h: 0 };
  const fit = (w: number, h: number) => {
    if (w === drawn.w && h === drawn.h) return;
    drawn.w = w;
    drawn.h = h;
    renderer.setSize(w, h, false);
  };
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const spot = new THREE.Vector3();
  const beside = new THREE.Vector3();
  const startX = -total / 2 + (letters[0]?.width ?? 2) * 0.45;
  const standX = offX - 1.25;

  /** Aims the camera and sets what the picture's size needs. */
  const aim = (shot: Shot, w: number, h: number) => {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.position.set(shot.x + Math.sin(shot.yaw) * Math.cos(shot.pitch) * shot.far, shot.y + Math.sin(shot.pitch) * shot.far, shot.z + Math.cos(shot.yaw) * Math.cos(shot.pitch) * shot.far);
    camera.lookAt(shot.x, shot.y, shot.z);
    camera.updateMatrixWorld();
    stroke.resolution.set(w, h);
    strokeOff.resolution.set(w, h);
    // The drawn outline keeps about the same thickness on screen.
    mascot.setOutline(((1.6 * Math.min(window.devicePixelRatio || 1, 2)) / h) * 2 * TAN * shot.far);
    fog.near = shot.far + 8;
    fog.far = shot.far + 64;
  };

  const drawPortrait = (input: StageFrame, index: number) => {
    const { target, pose, walk } = input.portraits[index];
    const w = target.width;
    const h = target.height;
    if (!w || !h) return;
    fit(Math.max(drawn.w, w), Math.max(drawn.h, h));
    set.visible = false;
    patch.visible = false;
    const local = target.getBoundingClientRect();
    const lookX = input.pointer.on ? clamp((input.pointer.x - (local.left + local.width / 2)) / 420, -1, 1) : 0;
    const lookY = input.pointer.on ? clamp((input.pointer.y - (local.top + local.height * 0.3)) / 420, -1, 1) : 0;
    const inspect = pose === "inspect";
    const cheer = pose === "cheer";
    const playful = input.tone === "playful";
    // Walking, it turns the way it goes and its steps follow the scroll; standing, it faces the visitor.
    const stride = pose === "walk" ? (walk?.stride ?? 0) : 0;
    mascot.group.position.set(0, 0, 0);
    mascot.group.rotation.y = inspect ? 0.3 : pose === "walk" ? (walk?.facing ?? 0) * 1.15 : lookX * 0.1;
    mascot.pose({
      phase: walk?.phase ?? 0,
      stride,
      raise: inspect ? 1 : 0,
      wave: cheer ? 1 : pose === "hello" && playful ? smooth(0.2, 0.5, input.time % 6) * (1 - smooth(2.2, 2.6, input.time % 6)) : 0,
      yaw: lookX * 0.34 * (1 - stride),
      pitch: lookY * 0.24 * (1 - stride),
      hop: cheer && playful ? Math.abs(Math.sin(input.time * 4.4)) * 0.05 : 0,
      time: input.time,
    });
    // The whole figure stands on the window's bottom edge; inspecting, it is closer.
    const tall = (inspect ? 1.0 : cheer ? 1.58 : 1.36) * MASCOT;
    const wide = (inspect ? 1.0 : 1.0) * MASCOT;
    const far = Math.max(tall / 2 / TAN, wide / 2 / (TAN * (w / h)));
    aim({ x: inspect ? -0.1 * MASCOT : 0, y: inspect ? 0.78 * MASCOT : far * TAN - 0.012, z: 0, far, yaw: 0, pitch: 0 }, w, h);
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.setScissorTest(true);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    const context = target.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, w, h);
    context.drawImage(canvas, 0, drawn.h - h, w, h, 0, 0, w, h);
  };

  const drawScene = (input: StageFrame, progress: number, host: HTMLElement): Glass | null => {
    const box = host.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.max(2, Math.round(box.width * ratio));
    const h = Math.max(2, Math.round(box.height * ratio));
    fit(w, h);
    set.visible = true;
    patch.visible = true;
    const aspect = w / h;
    const playful = input.tone === "playful";
    const far = (wide: number, tall: number) => Math.max(tall / 2 / TAN, wide / 2 / (TAN * aspect));

    // The mascot: stands and greets, walks along the front of the name, stops at the wrong
    // letter and looks up at it, then turns to the visitor and raises the magnifier.
    const walked = smooth(BEATS.walk[0], BEATS.walk[1], progress);
    const at = mix(startX, standX, walked);
    const moving = smooth(0, 0.06, walked) * (1 - smooth(0.94, 1, walked));
    const found = smooth(BEATS.found[0], BEATS.found[0] + 0.05, progress);
    const back = smooth(BEATS.raise[0] - 0.05, BEATS.raise[0] + 0.02, progress);
    const raise = smooth(BEATS.raise[0], BEATS.raise[1], progress);
    const facing = mix(mix(mix(0, Math.PI / 2, smooth(0.07, 0.12, progress)), Math.PI * 0.82, found), 0.1, back);
    const jump = playful ? Math.abs(Math.sin(smooth(BEATS.found[0], BEATS.found[0] + 0.07, progress) * Math.PI * 2)) * 0.22 * (1 - back) : 0;
    const pointerX = input.pointer.on ? clamp((input.pointer.x - (box.left + box.width / 2)) / (box.width / 2), -1, 1) : 0;
    const pointerY = input.pointer.on ? clamp((input.pointer.y - (box.top + box.height / 2)) / (box.height / 2), -1, 1) : 0;
    const atEase = 1 - smooth(0.05, 0.1, progress) + back;
    mascot.group.position.set(at, 0, walkZ);
    mascot.group.rotation.y = facing;
    mascot.pose({
      phase: (at - startX) * 3.4,
      stride: moving,
      raise,
      wave: playful ? (1 - smooth(0.04, 0.08, progress)) * (0.5 + 0.5 * Math.sin(input.time * 0.8)) : 0,
      yaw: pointerX * 0.4 * atEase,
      pitch: mix(pointerY * 0.2 * atEase, -0.5, found * (1 - back)),
      hop: jump,
      time: input.time,
    });

    // Once found, the wrong letter turns blue.
    frontOff.color.copy(tints.ink).lerp(tints.accent, found);
    sidesOff.color.copy(tints.side).lerp(tints.sideOff, found);
    strokeOff.color.copy(tints.ink).lerp(tints.accent, found);

    // The beetle fidgets on its letter, and hurries a little once it is seen.
    const hurry = 1 + found * (playful ? 2.2 : 0.8);
    bug.group.position.set(bugHome.x + Math.sin(input.time * 0.7 * hurry) * 0.18, bugHome.y + Math.sin(input.time * 0.45 * hurry + 1) * 0.32, bugHome.z);
    bug.group.rotation.z = LEAN + Math.cos(input.time * 0.7 * hurry) * 0.55;
    bug.walk(input.time * 7 * hurry, 0.3);

    // The camera: the whole name where the screen is wide enough for it, then low and close
    // along the letters with the mascot, then the two of them at the wrong letter, then close
    // on the magnifier.
    const room = Math.min(total + 4, 52 * 2 * TAN * aspect);
    const opening: Shot = { x: room > total + 3 ? 0 : startX + room / 2 - 2.4, y: size * 0.34, z: 0, far: room / (2 * TAN * aspect), yaw: 0, pitch: 0.06 };
    const along: Shot = { x: at + 2.2, y: 1.55, z: 0.5, far: far(Math.min(14, 7 + aspect * 4), 5.6), yaw: 0.42, pitch: 0.05 };
    const letter: Shot = { x: offX + 0.9, y: 2.1, z: 0.8, far: far(7.6, 6.8), yaw: -0.32, pitch: 0.08 };
    const close: Shot = { x: standX - 0.2 * MASCOT, y: 0.88 * MASCOT, z: walkZ, far: far(3.3, 3.0), yaw: 0.1, pitch: 0.04 };
    let shot = blend(opening, along, smooth(0.07, 0.24, progress));
    shot = blend(shot, letter, smooth(0.34, 0.5, progress));
    shot = blend(shot, close, smooth(BEATS.raise[0] - 0.03, BEATS.raise[1] + 0.03, progress));
    aim(shot, w, h);

    // The floor bulges where the pointer is.
    let power = 0;
    if (input.pointer.on) {
      ray.setFromCamera(new THREE.Vector2(pointerX, -pointerY), camera);
      if (ray.ray.intersectPlane(ground, spot) && spot.distanceTo(camera.position) < 120) {
        bulge.x = mix(bulge.x, spot.x, 0.2);
        bulge.z = mix(bulge.z, spot.z, 0.2);
        power = 0.5;
      }
    }
    bulge.power = mix(bulge.power, power, 0.12);
    if (bulge.power < 0.002) bulge.power = 0;
    bendFloor();

    renderer.setViewport(0, 0, w, h);
    renderer.clear();
    renderer.render(scene, camera);

    if (raise < 0.02) return null;
    mascot.lens.getWorldPosition(spot);
    beside.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(0.122 * MASCOT).add(spot);
    spot.project(camera);
    beside.project(camera);
    const centre = { x: ((spot.x + 1) / 2) * box.width, y: ((1 - spot.y) / 2) * box.height };
    return { ...centre, r: Math.abs(((beside.x + 1) / 2) * box.width - centre.x) };
  };

  return {
    canvas,
    setLook(look: Look, colours: Colours) {
      const line = look === "line";
      tints.ink.set(colours.ink);
      tints.paper.set(colours.paper);
      tints.accent.set(colours.accent);
      // The letters' sides: between paper and ink, so the fronts stand out against them.
      tints.side.copy(tints.paper).lerp(tints.ink, 0.1);
      tints.sideOff.copy(tints.accent).multiplyScalar(0.45);
      for (const letter of letters) {
        const wrong = letter === off;
        letter.mesh.material = line ? fill : [wrong ? frontOff : front, wrong ? sidesOff : sides];
        letter.edges.visible = line;
      }
      front.color.copy(tints.ink);
      frontOff.color.copy(tints.ink);
      sides.color.copy(tints.side);
      sidesOff.color.copy(tints.side);
      fill.color.copy(tints.paper);
      stroke.color.copy(tints.ink);
      strokeOff.color.copy(tints.ink);
      floorSkin.color.copy(tints.paper).lerp(tints.ink, 0.34);
      fog.color.copy(tints.paper);
      patchSkin.color.set(line ? colours.ink : "#000000");
      patchSkin.opacity = line ? 0.13 : 0.3;
      bug.recolour({ shell: colours.accent, skin: line ? colours.ink : "#17171c", eyes: colours.paper });
      mascot.setLook(look, colours);
    },
    frame(input) {
      input.portraits.forEach((_, index) => drawPortrait(input, index));
      return input.scene ? drawScene(input, input.scene.progress, input.scene.host) : null;
    },
    dispose() {
      disposables.forEach((item) => item.dispose());
      bug.dispose();
      mascot.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

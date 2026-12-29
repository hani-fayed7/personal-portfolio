import * as THREE from "three";
import type { Colours, Look } from "./types";

// The mascot: a small Hani with a large head, drawn like a cartoon. Dark curly hair, a short
// full beard, glasses, a blue jacket open over a light shirt, jeans and white shoes. It stands
// on y = 0, faces +z and is about 1.2 tall.
// Two looks: shaded (flat bands of light, with a drawn outline) and line (no light at all).

type Ink = "skin" | "hair" | "jacket" | "trim" | "shirt" | "jeans" | "shoe" | "frame" | "light";
const TINT: Record<Ink, string> = { skin: "#f1c7a6", hair: "#1d1816", jacket: "#0068c9", trim: "#0068c9", shirt: "#f5f1e9", jeans: "#5f7190", shoe: "#ffffff", frame: "#1c1c21", light: "#ffffff" };

export type MascotPose = {
  /** Grows with the distance walked. */
  phase: number;
  /** 0 standing, 1 walking. */
  stride: number;
  /** 0 arm down, 1 magnifier held up. */
  raise: number;
  /** 0 to 1: waving hello. */
  wave: number;
  /** Where the head looks, in radians. */
  yaw: number;
  pitch: number;
  hop: number;
  time: number;
  /** Ways of sending something off, each from 0 (not begun) to 1 (over): drawn back first, then let go.
      An overarm throw with the left arm, an underarm one with the right, and a kick. */
  toss?: number;
  lob?: number;
  kick?: number;
};

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const rise = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** The two halves of a throw or a kick: drawn back, then let go and followed through. */
const drawBack = (f: number) => rise(0, 0.14, f) * (1 - rise(0.16, 0.26, f));
const letGo = (f: number) => rise(0.16, 0.26, f) * (1 - rise(0.42, 0.85, f));

export function makeMascot() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const geometries = new Set<THREE.BufferGeometry>();

  // Three flat bands of light instead of a smooth fall-off.
  const bands = new THREE.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, THREE.RedFormat);
  bands.minFilter = bands.magFilter = THREE.NearestFilter;
  bands.needsUpdate = true;
  const inks = Object.keys(TINT) as Ink[];
  const shaded = {} as Record<Ink, THREE.MeshToonMaterial>;
  const flat = {} as Record<Ink, THREE.MeshBasicMaterial>;
  for (const ink of inks) {
    shaded[ink] = new THREE.MeshToonMaterial({ color: TINT[ink], gradientMap: bands });
    flat[ink] = new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  }
  // The outline: each shape again, a little larger and seen from inside, so only its rim shows.
  const grow = { value: 0.004 };
  const rimSkin = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
  rimSkin.onBeforeCompile = (shader) => {
    shader.uniforms.grow = grow;
    shader.vertexShader = `uniform float grow;\n${shader.vertexShader}`.replace(
      "#include <project_vertex>",
      "vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );\nmvPosition.xyz += normalize( normalMatrix * normal ) * grow;\ngl_Position = projectionMatrix * mvPosition;",
    );
  };
  const glassSkin = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });

  const parts: { mesh: THREE.Mesh; ink: Ink }[] = [];
  type Shape = { scale?: [number, number, number]; turn?: [number, number, number]; rim?: boolean };
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, ink: Ink, at: [number, number, number], shape: Shape = {}) => {
    geometries.add(geometry);
    const mesh = new THREE.Mesh(geometry, shaded[ink]);
    mesh.position.set(...at);
    if (shape.scale) mesh.scale.set(...shape.scale);
    if (shape.turn) mesh.rotation.set(...shape.turn);
    if (shape.rim !== false) mesh.add(new THREE.Mesh(geometry, rimSkin));
    parent.add(mesh);
    parts.push({ mesh, ink });
    return mesh;
  };
  const ball = (radius: number) => new THREE.SphereGeometry(radius, 28, 20);
  const pill = (radius: number, length: number) => new THREE.CapsuleGeometry(radius, length, 8, 20);
  const side = Math.PI / 2;
  const small = { rim: false };

  // Short legs and shoes.
  const legs = [-1, 1].map((x) => {
    const hip = new THREE.Group();
    hip.position.set(x * 0.088, 0.25, 0);
    body.add(hip);
    add(hip, pill(0.072, 0.07), "jeans", [0, -0.1, 0]);
    add(hip, ball(0.088), "shoe", [0, -0.196, 0.04], { scale: [1, 0.6, 1.5] });
    return hip;
  });

  // The jacket, open over the shirt.
  add(body, pill(0.175, 0.07), "jacket", [0, 0.425, 0]);
  add(body, pill(0.078, 0.13), "shirt", [0, 0.42, 0.142], { scale: [1, 1, 0.48] });
  for (const x of [-1, 1]) add(body, pill(0.024, 0.2), "trim", [x * 0.092, 0.43, 0.148], { turn: [0, 0, x * 0.1], scale: [1, 1, 0.8], rim: false });
  add(body, ball(0.085), "shirt", [0, 0.6, 0.04], { scale: [1.3, 0.45, 1] });

  // Arms. `right` is the mascot's own right arm, which holds the magnifier.
  const arm = (x: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(x * 0.205, 0.555, 0);
    body.add(shoulder);
    add(shoulder, pill(0.054, 0.12), "jacket", [0, -0.1, 0]);
    add(shoulder, ball(0.06), "skin", [0, -0.225, 0]);
    return shoulder;
  };
  const left = arm(1);
  const right = arm(-1);
  // Where something leaves from: each hand, the right foot, the top of the head.
  const mark = (parent: THREE.Object3D, at: [number, number, number]) => {
    const point = new THREE.Object3D();
    point.position.set(...at);
    parent.add(point);
    return point;
  };
  const anchors = { toss: mark(left, [0, -0.25, 0]), lob: mark(right, [0, -0.25, 0]), kick: mark(legs[0], [0, -0.2, 0.1]), head: new THREE.Object3D() };

  // The magnifier, in the right hand. It stays upright while the arm turns.
  const tool = new THREE.Group();
  tool.position.set(0, -0.23, 0.035);
  right.add(tool);
  add(tool, pill(0.017, 0.1), "frame", [0, 0.08, 0]);
  add(tool, new THREE.TorusGeometry(0.135, 0.018, 12, 48), "frame", [0, 0.28, 0]);
  const glassShape = new THREE.CircleGeometry(0.122, 40);
  geometries.add(glassShape);
  const lens = new THREE.Mesh(glassShape, glassSkin);
  lens.position.set(0, 0.28, 0);
  tool.add(lens);

  // The head: large, as in a cartoon.
  const head = new THREE.Group();
  head.position.set(0, 0.885, 0);
  body.add(head);
  anchors.head.position.set(0, 0.34, 0.1);
  head.add(anchors.head);
  const skull: [number, number, number] = [1, 0.94, 0.96];
  add(head, ball(0.29), "skin", [0, 0, 0], { scale: skull });
  for (const x of [-1, 1]) add(head, ball(0.058), "skin", [x * 0.283, -0.02, 0]);
  add(head, ball(0.03), "skin", [0, -0.018, 0.286], small);
  // Beard: the lower front of a slightly larger ball, from ear to ear.
  add(head, new THREE.SphereGeometry(0.3, 36, 18, side - 1.35, 2.7, 1.72, Math.PI - 1.72), "hair", [0, 0, 0], { scale: skull });
  add(head, pill(0.022, 0.1), "hair", [0, -0.068, 0.281], { turn: [0, 0, side], rim: false });
  // A smile inside the beard.
  add(head, new THREE.TorusGeometry(0.05, 0.011, 8, 20, Math.PI), "light", [0, -0.1, 0.268], { turn: [0.42, 0, Math.PI], rim: false });
  const eyes = [-1, 1].map((x) => {
    const eye = add(head, ball(0.03), "frame", [x * 0.102, 0.035, 0.262], { scale: [1, 1.25, 0.6], rim: false });
    add(eye, ball(0.01), "light", [0.009, 0.011, 0.024], small);
    return eye;
  });
  for (const x of [-1, 1]) {
    add(head, pill(0.013, 0.07), "hair", [x * 0.104, 0.128, 0.262], { turn: [0, 0, side + x * 0.14], rim: false });
    // A ring with four sides, turned to stand on its edge: a rectangular frame.
    add(head, new THREE.TorusGeometry(0.08, 0.009, 8, 4), "frame", [x * 0.106, 0.036, 0.287], { turn: [0, x * 0.2, Math.PI / 4], scale: [1.16, 1.16, 1], rim: false });
  }
  add(head, pill(0.008, 0.02), "frame", [0, 0.048, 0.296], { turn: [0, 0, side], rim: false });
  // Curls: a full mop over the top and back of the head, with a few falling on the forehead.
  const curl = new THREE.SphereGeometry(1, 18, 14);
  for (let index = 0; index < 46; index += 1) {
    const t = (index + 0.5) / 46;
    const down = Math.acos(1 - t * 1.22);
    const around = index * 2.399963;
    const [x, y, z] = [Math.sin(down) * Math.cos(around), Math.cos(down), Math.sin(down) * Math.sin(around)];
    // Keep the face clear, but let the hair come down over the top of the forehead.
    if (z > 0.35 && y < 0.62) continue;
    const size = (0.098 + ((index * 7) % 5) * 0.009) * (y > 0.3 ? 1.1 : 0.9);
    add(head, curl, "hair", [x * 0.262, y * 0.255 + 0.035, z * 0.262 - 0.012], { scale: [size, size, size] });
  }

  const tints = { ink: new THREE.Color(), paper: new THREE.Color(), accent: new THREE.Color() };

  const pose = (now: MascotPose) => {
    const swing = Math.sin(now.phase) * 0.8 * now.stride;
    const toss = now.toss ?? 0;
    const lob = now.lob ?? 0;
    const kick = now.kick ?? 0;
    legs[0].rotation.x = swing + drawBack(kick) * 0.6 - letGo(kick) * 1.3;
    legs[1].rotation.x = -swing;
    // Overarm: the arm goes up and back, then comes forward.
    left.rotation.x = swing * 0.8 - drawBack(toss) * 3.5 - letGo(toss) * 1.15;
    left.rotation.z = mix(0.14, 2.5 + Math.sin(now.time * 9) * 0.32, now.wave);
    // Underarm: back first, then up and forward.
    right.rotation.x = mix(-swing * 0.8, -1.45, now.raise) + drawBack(lob) * 0.95 - letGo(lob) * 1.7;
    right.rotation.z = -0.14;
    body.rotation.x = letGo(kick) * -0.13 + letGo(toss) * 0.1;
    tool.rotation.x = -right.rotation.x;
    tool.scale.setScalar(Math.max(0.001, Math.min(1, now.raise * 1.6)));
    body.position.y = Math.abs(Math.sin(now.phase)) * 0.022 * now.stride + now.hop;
    body.rotation.z = Math.sin(now.phase) * 0.05 * now.stride;
    body.scale.y = 1 + Math.sin(now.time * 1.7) * 0.008;
    head.rotation.set(now.pitch, now.yaw, Math.sin(now.time * 0.9) * 0.025 + Math.sin(now.phase) * 0.03 * now.stride);
    const blink = now.time % 4.2 < 0.13 ? 0.12 : 1;
    for (const eye of eyes) eye.scale.y = 1.25 * blink;
  };

  return {
    group,
    head,
    lens,
    anchors,
    pose,
    /** How thick the drawn outline is, in the units of the scene. */
    setOutline(width: number) {
      grow.value = width;
    },
    setLook(look: Look, colours: Colours) {
      tints.ink.set(colours.ink);
      tints.paper.set(colours.paper);
      tints.accent.set(colours.accent);
      const night = tints.paper.getHSL({ h: 0, s: 0, l: 0 }).l < 0.5;
      rimSkin.color.copy(tints.ink);
      glassSkin.color.copy(tints.accent);
      // The jacket is the site's one blue, in both looks.
      shaded.jacket.color.copy(tints.accent);
      shaded.trim.color.copy(tints.accent).multiplyScalar(0.62);
      // Line look: paper with a drawn outline, the jacket in blue, and hair that stays dark in
      // both themes (black on white paper, dark grey with a light outline on black).
      for (const ink of inks) flat[ink].color.copy(tints.paper);
      flat.jacket.color.copy(tints.accent);
      flat.trim.color.copy(tints.ink);
      flat.frame.color.copy(tints.ink);
      flat.hair.color.copy(tints.paper).lerp(tints.ink, night ? 0.05 : 1);
      flat.light.color.copy(night ? tints.ink : tints.paper);
      for (const part of parts) part.mesh.material = look === "line" ? flat[part.ink] : shaded[part.ink];
    },
    dispose() {
      geometries.forEach((geometry) => geometry.dispose());
      for (const ink of inks) {
        shaded[ink].dispose();
        flat[ink].dispose();
      }
      rimSkin.dispose();
      glassSkin.dispose();
      bands.dispose();
    },
  };
}

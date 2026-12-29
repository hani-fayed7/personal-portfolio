import * as THREE from "three";

// The mascot of this prototype: a small Hani with a large head, drawn like a cartoon. It began
// as a copy of the earlier prototype's figure (two-views/mascot.ts, left as it was) and was
// then drawn closer to him, from the two photographs the designer gave (they are not in the
// repository): dark curls, full on top and short at the sides; a full beard and a moustache
// (the earlier ones, which the designer preferred); thin rectangular glasses.
// It has twelve outfits, and changes from one to the next when it is pressed. The first, a
// white T-shirt with a tick, is the one it starts in; "suit" is the black suit of the
// photograph, which the About screen shows large. Only black, white, greys and the site's blue.
// It stands on y = 0, faces +z and is about 1.37 tall with its hair. What it uses is folded
// away until it is needed: a jetpack, the things it types a skill in on (a keyboard, a phone,
// a joystick, one large button, a microphone), a fishing rod, a magnet and a net.
// Shaded in flat bands of light. It has no drawn outline (the designer asked to try it
// without one): a light from behind picks out its edge instead, so that its dark hair and
// suit stand off a dark page, and its white T-shirt off a light one.

export type Colours = { paper: string; ink: string; accent: string };
export const OUTFITS = ["tee", "jacket", "hoodie", "stripes", "dungarees", "vest", "blazer", "suit", "coat", "detective", "astronaut", "cape"] as const;
export type Outfit = (typeof OUTFITS)[number];
/** What it enters a skill's command on. */
export const DEVICES = ["keys", "phone", "stick", "button", "mic"] as const;
export type Device = (typeof DEVICES)[number];

type Ink = "skin" | "hair" | "top" | "sleeve" | "trim" | "shirt" | "neck" | "mark" | "zip" | "band" | "jeans" | "shoe" | "frame" | "light" | "pack" | "tool" | "ring" | "flame" | "cape";
const TINT: Record<Ink, string> = {
  skin: "#eec2a0",
  hair: "#261e1b",
  top: "#0068c9",
  sleeve: "#0068c9",
  trim: "#0068c9",
  shirt: "#f3ecdf",
  neck: "#f3ecdf",
  mark: "#0068c9",
  zip: "#b3ab9c",
  band: "#0068c9",
  jeans: "#5f7190",
  shoe: "#ffffff",
  frame: "#1c1c21",
  light: "#ffffff",
  pack: "#d6d6dc",
  tool: "#5d6170",
  ring: "#f3f3f1",
  flame: "#5ab0ff",
  cape: "#0068c9",
};
/** The inks an outfit can change. */
const DYED = ["top", "sleeve", "trim", "shirt", "neck", "mark", "zip", "band", "jeans", "shoe"] as const;
/** What each outfit is made of. "blue" is the site's accent, "deep" a darker shade of it. */
const CLOTH: Record<Outfit, Partial<Record<(typeof DYED)[number], string>>> = {
  tee: { top: "#f4f1ea", sleeve: "#f4f1ea", trim: "blue", neck: "blue", mark: "blue" },
  jacket: { top: "blue", sleeve: "blue", trim: "deep", shirt: "#f3ecdf", neck: "#f3ecdf" },
  hoodie: { top: "blue", sleeve: "blue", trim: "deep", neck: "deep", jeans: "#3b3b46" },
  stripes: { top: "#f4f1ea", sleeve: "#f4f1ea", neck: "#f4f1ea", band: "blue", jeans: "#3d4a66" },
  dungarees: { top: "#f4f1ea", sleeve: "#f4f1ea", neck: "#f4f1ea", band: "#4a5a78", zip: "#f1ede2" },
  vest: { top: "blue", sleeve: "#f4f1ea", neck: "blue", band: "deep", zip: "#ffffff", jeans: "#3b3b46" },
  blazer: { top: "#30303b", sleeve: "#30303b", trim: "#444452", shirt: "#f4f1ea", neck: "#f4f1ea", mark: "blue", zip: "#77778a", jeans: "#30303b" },
  // The black suit of the photograph: black shirt, black tie, black shoes. Each part is a shade of its own, so that the suit keeps its shape.
  suit: { top: "#2a2a33", sleeve: "#2a2a33", trim: "#3d3d4a", shirt: "#17171c", neck: "#17171c", mark: "#4a4a58", zip: "#62627a", jeans: "#25252d", shoe: "#17171c" },
  coat: { top: "#f6f6f2", sleeve: "#f6f6f2", trim: "#c4c4cc", shirt: "blue", neck: "blue", mark: "blue", jeans: "#3b3b46" },
  detective: { top: "#8f919d", sleeve: "#8f919d", trim: "#6f717d", shirt: "#f4f1ea", neck: "#f4f1ea", mark: "blue", band: "#45474f", zip: "#e9e9ee", jeans: "#3b3b46", shoe: "#2c2c33" },
  astronaut: { top: "#f2f2ee", sleeve: "#f2f2ee", trim: "#c3c5cf", neck: "#c3c5cf", band: "blue", mark: "blue", jeans: "#f2f2ee", shoe: "#c3c5cf" },
  cape: { top: "#f4f1ea", sleeve: "#f4f1ea", trim: "blue", neck: "blue", mark: "blue" },
};
/** The pieces each outfit wears, besides the body they all share. */
const WEARS: Record<Outfit, string> = {
  tee: "short tick mop",
  jacket: "long open collar pockets zip mop",
  hoodie: "long strings hood pouch mop",
  stripes: "long rings mop",
  dungarees: "short bib mop",
  vest: "long puffs mop",
  blazer: "long vee lapels tie buttons square mop",
  suit: "long vee lapels tie buttons pin mop",
  coat: "long open collar skirt pen mop",
  detective: "long open collar trench cap",
  astronaut: "long astro mop",
  cape: "short tick cloak mop",
};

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
  /** 0 to 1: the jetpack is out and lit, the legs hang. lean is how hard it flies sideways, from -1 to 1. */
  fly?: number;
  lean?: number;
  /** 0 to 1: on a ladder, both hands up. rung grows as it climbs, and moves hands and feet in turn. */
  climbing?: number;
  rung?: number;
  /** 0 to 1: typing a skill in, and what on. */
  typing?: number;
  device?: Device;
  /** 0 to 1: going up under balloons, its left hand up at their strings. */
  float?: number;
  /** 0 to 1: holding a fishing rod out, or a magnet. lift is how high either points, in radians above level. */
  rod?: number;
  magnet?: number;
  lift?: number;
  /** One swing of its net, from 0 (not begun) to 1 (over): raised, brought down in front of it, lifted again. */
  net?: number;
  /** Which way it has turned to use the magnet or the net: -1 to the left of the picture, 1 to the right.
      It uses the arm that is then on its far side, so that what it holds is not in front of its face. */
  side?: number;
  /** 0 to 1: picked up, and dangling. sway is how hard it is swung: at 1 its feet trail to the left, as when it is carried to the right. */
  held?: number;
  sway?: number;
  /** 0 to 1: under a parachute, a hand up at each strap. */
  chute?: number;
};

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const rise = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** The two halves of a throw or a kick: drawn back, then let go and followed through. */
const drawBack = (f: number) => rise(0, 0.14, f) * (1 - rise(0.16, 0.26, f));
const letGo = (f: number) => rise(0.16, 0.26, f) * (1 - rise(0.42, 0.85, f));
/** How far the body reaches out from its middle line at a height: it is a capsule. */
const girth = (y: number) => Math.sqrt(Math.max(0, 0.175 * 0.175 - Math.max(0, Math.abs(y - 0.425) - 0.035) ** 2));

// The light from behind, added to the flat bands: each shape is mixed toward a colour, more and more toward its
// edge (rimSet.w says how fast), so that it reads as light and not as a drawn line.
// What is dark is mixed toward rimColor (rimSet.y), and on a dark page is also lifted a little all over (rimFill),
// as in a dark room with some light in it. What is nearly white is mixed toward rimPale (rimSet.z): on a light page
// that shades its edge. A part of rimColor also comes from up and to the left, on everything (rimSet.x).
// rimOn is 0 for what is always on the face.
const RIM = /* glsl */ `{
	float rimFacing = saturate( dot( normalize( vViewPosition ), normal ) );
	float rimEdge = pow( 1.0 - rimFacing, rimSet.w );
	float rimLow = min( outgoingLight.r, min( outgoingLight.g, outgoingLight.b ) );
	float rimHigh = max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) );
	float rimDark = 1.0 - smoothstep( 0.03, 0.2, rimHigh );
	float rimKick = smoothstep( -0.1, 0.75, dot( normal.xy, vec2( -0.64, 0.77 ) ) );
	outgoingLight += rimFill * rimDark * rimOn;
	outgoingLight = mix( outgoingLight, rimColor, rimOn * min( 1.0, rimEdge * ( rimSet.x * rimKick + rimSet.y * rimDark ) ) );
	outgoingLight = mix( outgoingLight, rimPale, rimOn * min( 1.0, rimEdge * rimSet.z * smoothstep( 0.3, 0.55, rimLow ) ) );
}`;

/** The light from behind on each page: its colour on what is dark, and on what is nearly white; what is added all over to
    what is dark; then how much of the first comes from up and to the left on everything, how much goes all round what is
    dark, how much of the second goes all round what is nearly white, and how fast it all grows toward the edge. */
const RIM_ON: Record<"dark" | "light", { colour: string; pale: string; fill: string; set: [number, number, number, number] }> = {
  dark: { colour: "#8496bd", pale: "#ffffff", fill: "#1d1e26", set: [0.3, 0.75, 0, 3.4] },
  light: { colour: "#6b7084", pale: "#7d8394", fill: "#000000", set: [0, 0.5, 0.85, 2.4] },
};

export function makeMascot() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const geometries = new Set<THREE.BufferGeometry>();

  // Three flat bands of light instead of a smooth fall-off.
  const bands = new THREE.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, THREE.RedFormat);
  bands.minFilter = bands.magFilter = THREE.NearestFilter;
  bands.needsUpdate = true;
  const rimLight = { rimColor: { value: new THREE.Color() }, rimPale: { value: new THREE.Color() }, rimFill: { value: new THREE.Color() }, rimSet: { value: new THREE.Vector4() } };
  const inks = Object.keys(TINT) as Ink[];
  const shaded = {} as Record<Ink, THREE.MeshToonMaterial>;
  for (const ink of inks) {
    const material = new THREE.MeshToonMaterial({ color: TINT[ink], gradientMap: bands, side: ink === "cape" ? THREE.DoubleSide : THREE.FrontSide });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, rimLight);
      // The eyes and the glasses are always on the face: they keep their own colour to the edge.
      shader.uniforms.rimOn = { value: ink === "frame" ? 0 : 1 };
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 rimColor;\nuniform vec3 rimPale;\nuniform vec3 rimFill;\nuniform vec4 rimSet;\nuniform float rimOn;")
        .replace("#include <opaque_fragment>", `${RIM}\n#include <opaque_fragment>`);
    };
    shaded[ink] = material;
  }
  // A drawn outline, made only if it is asked for: each shape again, a little larger and seen from inside, so only its rim shows.
  const grow = { value: 0 };
  const rimSkin = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
  rimSkin.onBeforeCompile = (shader) => {
    shader.uniforms.grow = grow;
    shader.vertexShader = `uniform float grow;\n${shader.vertexShader}`.replace(
      "#include <project_vertex>",
      "vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );\nmvPosition.xyz += normalize( normalMatrix * normal ) * grow;\ngl_Position = projectionMatrix * mvPosition;",
    );
  };
  const outlined: THREE.Mesh[] = [];
  let rims: THREE.Mesh[] | null = null;
  let drawn = false;
  const glassSkin = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  const bubbleSkin = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.09, depthWrite: false });
  // The net's bag: see-through, with its mesh drawn over it.
  const bagSkin = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false });
  const meshSkin = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, wireframe: true, depthWrite: false });

  /** What belongs to some outfits only: shown when the outfit worn has that piece. */
  const pieces: { object: THREE.Object3D; name: string }[] = [];
  const piece = <T extends THREE.Object3D>(name: string, object: T) => {
    pieces.push({ object, name });
    return object;
  };
  type Shape = { scale?: [number, number, number]; turn?: [number, number, number]; rim?: boolean };
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, ink: Ink, at: [number, number, number], shape: Shape = {}) => {
    geometries.add(geometry);
    const mesh = new THREE.Mesh(geometry, shaded[ink]);
    mesh.position.set(...at);
    if (shape.scale) mesh.scale.set(...shape.scale);
    if (shape.turn) mesh.rotation.set(...shape.turn);
    if (shape.rim !== false) outlined.push(mesh);
    parent.add(mesh);
    return mesh;
  };
  const hold = (parent: THREE.Object3D, at: [number, number, number]) => {
    const holder = new THREE.Group();
    holder.position.set(...at);
    parent.add(holder);
    return holder;
  };
  const ball = (radius: number) => new THREE.SphereGeometry(radius, 28, 20);
  const pill = (radius: number, length: number) => new THREE.CapsuleGeometry(radius, length, 8, 20);
  const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
  const tube = (top: number, bottom: number, height: number) => new THREE.CylinderGeometry(top, bottom, height, 24);
  /** A patch that lies on something round and upright: so wide (in radians, to each side of the front) and so tall. */
  const patch = (radius: number, height: number, half: number) => new THREE.CylinderGeometry(radius, radius, height, 12, 1, true, -half, half * 2);
  const side = Math.PI / 2;
  const small = { rim: false };
  /** A band that lies level round something upright. */
  const ring = (parent: THREE.Object3D, radius: number, thick: number, ink: Ink, y: number) => add(parent, new THREE.TorusGeometry(radius, thick, 8, 36), ink, [0, y, 0], { turn: [side, 0, 0], rim: false });

  // Short legs and shoes.
  const legs = [-1, 1].map((x) => {
    const hip = hold(body, [x * 0.088, 0.25, 0]);
    add(hip, pill(0.072, 0.07), "jeans", [0, -0.1, 0]);
    add(hip, ball(0.088), "shoe", [0, -0.196, 0.04], { scale: [1, 0.6, 1.5] });
    // The astronaut: a blue band above each boot.
    piece("astro", ring(hip, 0.075, 0.014, "band", -0.132));
    return hip;
  });

  // The top. Every outfit has the same body, and its own pieces on it.
  add(body, pill(0.175, 0.07), "top", [0, 0.425, 0]);
  add(body, ball(0.085), "neck", [0, 0.6, 0.04], { scale: [1.3, 0.45, 1] });
  // Open at the front over what is worn under it: the jacket, the lab coat, the detective's coat.
  piece("open", add(body, pill(0.078, 0.13), "shirt", [0, 0.42, 0.142], { scale: [1, 1, 0.48] }));
  // The blazer and the suit close lower down: a shorter opening, with a lapel down each side of it.
  piece("vee", add(body, pill(0.07, 0.07), "shirt", [0, 0.478, 0.147], { scale: [1, 1, 0.48] }));
  for (const x of [-1, 1]) {
    piece("open", add(body, pill(0.024, 0.2), "trim", [x * 0.092, 0.43, 0.148], { turn: [0, 0, x * 0.1], scale: [1, 1, 0.8], rim: false }));
    for (const name of ["open", "vee"]) piece(name, add(body, ball(0.04), "shirt", [x * 0.042, 0.583, 0.128], { scale: [1.15, 0.5, 0.8], turn: [0.5, 0, x * -0.5], rim: false }));
    // A collar.
    piece("collar", add(body, ball(0.06), "top", [x * 0.125, 0.578, 0.075], { scale: [1.25, 0.42, 1], turn: [0.35, 0, x * -0.55] }));
    // A lapel: wide at the shoulder, running down to the first button.
    piece("lapels", add(body, pill(0.036, 0.115), "trim", [x * 0.079, 0.492, 0.153], { turn: [-0.22, 0, x * -0.33], scale: [1, 1, 0.42] }));
    // The jacket: a chest pocket with its flap and button on each side.
    const pocket = piece("pockets", hold(body, [x * 0.132, 0.468, 0.118]));
    pocket.rotation.y = x * 0.82;
    add(pocket, box(0.07, 0.062, 0.012), "top", [0, -0.012, 0]);
    add(pocket, box(0.076, 0.026, 0.016), "trim", [0, 0.022, 0.002], small);
    add(pocket, ball(0.008), "light", [0, 0.018, 0.012], small);
    // The hoodie: two strings.
    piece("strings", add(body, pill(0.007, 0.085), "light", [x * 0.034, 0.5, 0.178], small));
    // The dungarees: a strap over each shoulder, front and back, with a button where it meets the bib.
    piece("bib", add(body, pill(0.018, 0.1), "jeans", [x * 0.086, 0.58, 0.1], { turn: [-0.8, 0, 0], rim: false }));
    piece("bib", add(body, pill(0.018, 0.1), "jeans", [x * 0.086, 0.58, -0.1], { turn: [0.8, 0, 0], rim: false }));
    piece("bib", add(body, ball(0.016), "zip", [x * 0.08, 0.536, 0.172], small));
  }
  // The jacket: a short zip on the top under it.
  piece("zip", add(body, pill(0.006, 0.07), "zip", [0, 0.52, 0.181], small));
  piece("zip", add(body, ball(0.011), "zip", [0, 0.475, 0.183], small));
  // The hoodie: its hood, lying on the back of the neck, and one wide pocket at the front.
  piece("hood", add(body, ball(0.13), "top", [0, 0.625, -0.085], { scale: [1.4, 0.72, 0.95] }));
  piece("pouch", add(body, ball(0.1), "trim", [0, 0.345, 0.128], { scale: [1.3, 0.5, 0.5] }));
  // The T-shirt: a tick on the chest, as on a test that has passed.
  const tick = piece("tick", hold(body, [0.012, 0.455, 0.18]));
  add(tick, pill(0.011, 0.03), "mark", [-0.038, -0.012, 0], { turn: [0, 0, 0.75], rim: false });
  add(tick, pill(0.011, 0.085), "mark", [0.018, 0.012, 0], { turn: [0, 0, -0.62], rim: false });
  // The lab coat: it comes down over the legs, and has a pen in its chest pocket.
  piece("skirt", add(body, tube(0.172, 0.196, 0.17), "top", [0, 0.262, 0]));
  const chest = piece("pen", hold(body, [0.132, 0.468, 0.118]));
  chest.rotation.y = 0.82;
  add(chest, box(0.066, 0.056, 0.012), "top", [0, -0.012, 0]);
  add(chest, pill(0.007, 0.04), "mark", [0.012, 0.03, 0.008], small);
  // The blazer and the suit: a tie, two buttons, and on the chest a square of cloth (the blazer) or a small pin (the suit).
  piece("tie", add(body, ball(0.026), "mark", [0, 0.556, 0.162], { scale: [1, 0.85, 0.7], rim: false }));
  piece("tie", add(body, pill(0.021, 0.07), "mark", [0, 0.482, 0.18], { scale: [1, 1, 0.45], rim: false }));
  for (const y of [0.352, 0.294]) piece("buttons", add(body, ball(0.0135), "zip", [0, y, girth(y) + 0.004], small));
  piece("square", add(body, box(0.044, 0.014, 0.012), "light", [0.118, 0.5, 0.13], { turn: [0, 0.82, 0], rim: false }));
  piece("pin", add(body, ball(0.0115), "light", [0.096, 0.538, 0.16], small));
  // The striped top: blue bands round the body.
  for (const y of [0.3, 0.37, 0.44, 0.51, 0.575]) piece("rings", ring(body, girth(y) + 0.002, 0.0125, "band", y));
  // The dungarees: denim up to the waist, and a bib with a pocket on the chest.
  piece("bib", add(body, new THREE.SphereGeometry(0.1815, 28, 12, 0, Math.PI * 2, side, side), "jeans", [0, 0.39, 0]));
  piece("bib", add(body, tube(0.1815, 0.1815, 0.055), "jeans", [0, 0.4175, 0], small));
  piece("bib", add(body, patch(0.184, 0.13, 0.56), "jeans", [0, 0.487, 0], small));
  piece("bib", add(body, patch(0.187, 0.052, 0.25), "band", [0, 0.48, 0], small));
  // The puffer vest: stitched across in bands, a high collar, and a zip down the front.
  for (const y of [0.325, 0.4, 0.475, 0.55]) piece("puffs", ring(body, girth(y) + 0.003, 0.0095, "band", y));
  piece("puffs", ring(body, 0.105, 0.036, "neck", 0.612));
  piece("puffs", add(body, pill(0.0065, 0.2), "zip", [0, 0.46, 0.179], small));
  // The detective: a long coat with a belt, a short cape over the shoulders, and (on the head, below) a cap with a peak at the front and the back.
  piece("trench", add(body, tube(0.176, 0.212, 0.22), "top", [0, 0.233, 0]));
  piece("trench", ring(body, girth(0.36) + 0.005, 0.014, "band", 0.36));
  piece("trench", add(body, box(0.042, 0.036, 0.014), "zip", [0, 0.36, girth(0.36) + 0.016], small));
  piece("trench", add(body, new THREE.SphereGeometry(0.25, 28, 12, 0, Math.PI * 2, 0, side), "trim", [0, 0.49, 0], { scale: [1.14, 0.56, 0.92] }));
  // The astronaut: a ring at the neck, and a box of switches on the chest.
  piece("astro", ring(body, 0.116, 0.032, "trim", 0.612));
  const switches = piece("astro", hold(body, [0, 0.452, 0.172]));
  add(switches, box(0.125, 0.085, 0.035), "trim", [0, 0, 0]);
  add(switches, ball(0.013), "flame", [-0.034, 0.014, 0.02], small);
  add(switches, ball(0.013), "light", [0, 0.014, 0.02], small);
  add(switches, ball(0.013), "tool", [0.034, 0.014, 0.02], small);
  add(switches, box(0.09, 0.012, 0.012), "tool", [0, -0.018, 0.016], small);
  // And a glass helmet round the head: a faint ball, its edge as a ring that always faces the visitor, and a glint on it.
  const helmet = piece("astro", hold(body, [0, 0.975, 0]));
  const bubbleShape = new THREE.SphereGeometry(0.42, 32, 20);
  geometries.add(bubbleShape);
  helmet.add(new THREE.Mesh(bubbleShape, bubbleSkin));
  add(helmet, new THREE.TorusGeometry(0.42, 0.008, 6, 64), "pack", [0, 0, 0], small);
  add(helmet, new THREE.TorusGeometry(0.345, 0.011, 6, 24, 0.62), "light", [0, 0, 0.2], { turn: [0, 0, 2.05], rim: false });
  // The cape: it hangs from the shoulders down the back, with a knot at the neck, and streams out when it flies.
  const cloak = piece("cloak", hold(body, [0, 0.6, -0.02]));
  add(cloak, new THREE.CylinderGeometry(0.19, 0.31, 0.5, 24, 1, true, Math.PI - 1.35, 2.7), "cape", [0, -0.25, 0], small);
  piece("cloak", add(body, ball(0.03), "cape", [0, 0.585, 0.15], small));
  // Under a parachute: a harness, round the chest and over each shoulder.
  const harness = hold(body, [0, 0, 0]);
  ring(harness, girth(0.47) + 0.004, 0.012, "tool", 0.47);
  for (const x of [-1, 1]) {
    add(harness, pill(0.012, 0.1), "tool", [x * 0.09, 0.55, 0.112], { turn: [-0.62, 0, 0], rim: false });
    add(harness, box(0.03, 0.03, 0.012), "pack", [x * 0.09, 0.478, 0.16], small);
  }
  harness.visible = false;

  // Arms. `right` is the mascot's own right arm, which holds the magnifier. The T-shirt has short sleeves.
  const arm = (x: number) => {
    const shoulder = hold(body, [x * 0.205, 0.555, 0]);
    piece("long", add(shoulder, pill(0.054, 0.12), "sleeve", [0, -0.1, 0]));
    piece("short", add(shoulder, pill(0.058, 0.03), "sleeve", [0, -0.045, 0]));
    piece("short", add(shoulder, pill(0.046, 0.1), "skin", [0, -0.125, 0]));
    add(shoulder, ball(0.06), "skin", [0, -0.225, 0]);
    for (const y of [-0.045, -0.105, -0.165]) piece("rings", ring(shoulder, 0.0555, 0.0095, "band", y));
    // The astronaut: gloves, a blue band at each wrist and a blue patch on each shoulder.
    piece("astro", add(shoulder, ball(0.064), "trim", [0, -0.225, 0]));
    piece("astro", ring(shoulder, 0.057, 0.013, "band", -0.168));
    piece("astro", add(shoulder, ball(0.03), "band", [x * 0.047, -0.03, 0.012], { scale: [0.45, 1, 1], rim: false }));
    return shoulder;
  };
  const left = arm(1);
  const right = arm(-1);
  const other = (shoulder: THREE.Group) => (shoulder === left ? right : left);
  /** Something held in a hand. It is put in whichever hand takes it, and points its own way while the arm turns. */
  const inHand = (shoulder: THREE.Group) => {
    const holder = hold(shoulder, [0, -0.23, 0.035]);
    holder.visible = false;
    return holder;
  };
  const want = new THREE.Quaternion();
  const turn = new THREE.Euler(0, 0, 0, "ZYX");
  /** Points what a hand holds: tipped forward from upright by `forward` (1.57 is level, straight ahead), then to its left by `aside`. */
  const point = (holder: THREE.Object3D, shoulder: THREE.Group, forward: number, aside = 0) => {
    if (holder.parent !== shoulder) shoulder.add(holder);
    holder.quaternion.copy(shoulder.quaternion).invert().multiply(want.setFromEuler(turn.set(forward, 0, aside)));
  };
  /** Shows something only while it is in use, growing in and out. */
  const show = (object: THREE.Object3D, amount: number) => {
    object.visible = amount > 0.02;
    if (object.visible) object.scale.setScalar(Math.max(0.001, Math.min(1, amount * 1.4)));
  };

  // What it types a skill in on. Each shows only while it is used.
  // A keyboard.
  const keys = hold(body, [0, 0.385, 0.27]);
  keys.rotation.x = 0.42;
  add(keys, box(0.36, 0.02, 0.14), "tool", [0, 0, 0]);
  add(keys, box(0.31, 0.008, 0.1), "pack", [0, 0.012, 0], small);
  keys.visible = false;
  // A phone, held in both hands: its back, with the camera in a corner.
  const phone = hold(body, [0, 0.47, 0.236]);
  phone.rotation.x = 0.5;
  add(phone, box(0.104, 0.178, 0.02), "flame", [0, 0, 0]);
  add(phone, box(0.04, 0.04, 0.008), "tool", [-0.022, 0.058, 0.012], small);
  add(phone, ball(0.0095), "light", [-0.022, 0.058, 0.017], small);
  phone.visible = false;
  // A joystick: a box with a stick (in its right hand) and a button (under its left).
  const pad = hold(body, [0, 0.35, 0.235]);
  pad.rotation.x = 0.4;
  add(pad, box(0.35, 0.062, 0.15), "tool", [0, 0, 0]);
  add(pad, box(0.32, 0.008, 0.12), "pack", [0, 0.034, 0], small);
  const stick = hold(pad, [-0.11, 0.034, -0.03]);
  add(stick, tube(0.011, 0.011, 0.085), "frame", [0, 0.042, 0], small);
  add(stick, ball(0.036), "flame", [0, 0.1, 0]);
  const tapped = add(pad, tube(0.04, 0.04, 0.026), "flame", [0.1, 0.044, -0.03], small);
  for (const x of [-1, 1]) add(pad, ball(0.011), "light", [x * 0.02, 0.04, 0.03], small);
  pad.visible = false;
  // One large button, in front of it: its fists go up and come down on it.
  const buzzer = hold(body, [0, 0.352, 0.212]);
  buzzer.rotation.x = 0.34;
  add(buzzer, tube(0.142, 0.154, 0.055), "tool", [0, 0, 0]);
  add(buzzer, tube(0.124, 0.124, 0.012), "pack", [0, 0.032, 0], small);
  const dome = add(buzzer, ball(0.112), "flame", [0, 0.034, 0], { scale: [1, 0.5, 1] });
  buzzer.visible = false;
  // A microphone, in a hand.
  const mic = inHand(right);
  add(mic, pill(0.016, 0.075), "tool", [0, 0.05, 0]);
  add(mic, ball(0.044), "pack", [0, 0.135, 0]);
  add(mic, new THREE.TorusGeometry(0.031, 0.009, 8, 24), "flame", [0, 0.1, 0], { turn: [side, 0, 0], rim: false });
  const device: Record<Device, THREE.Object3D> = { keys, phone, stick: pad, button: buzzer, mic };
  /** How far each of them is out, eased here so that one gives way to the next. */
  const using: Record<Device, number> = { keys: 0, phone: 0, stick: 0, button: 0, mic: 0 };

  // Where something leaves from, or is held: each hand, the right foot, the top of the head.
  const mark = (parent: THREE.Object3D, at: [number, number, number]) => {
    const spot = new THREE.Object3D();
    spot.position.set(...at);
    parent.add(spot);
    return spot;
  };
  const anchors = {
    toss: mark(left, [0, -0.25, 0]),
    lob: mark(right, [0, -0.25, 0]),
    kick: mark(legs[0], [0, -0.2, 0.1]),
    head: new THREE.Object3D(),
    /** The middle of each hand, the end of the rod, and the middle of the net's hoop. */
    left: mark(left, [0, -0.235, 0]),
    right: mark(right, [0, -0.235, 0]),
    tip: new THREE.Object3D(),
    hoop: new THREE.Object3D(),
  };

  // The magnifier, in the right hand. It stays upright while the arm turns. Its frame is the colour of the page's text, so that it shows on either page.
  const tool = hold(right, [0, -0.23, 0.035]);
  add(tool, pill(0.017, 0.1), "ring", [0, 0.08, 0]);
  add(tool, new THREE.TorusGeometry(0.135, 0.018, 12, 48), "ring", [0, 0.28, 0]);
  const glassShape = new THREE.CircleGeometry(0.122, 40);
  geometries.add(glassShape);
  const lens = new THREE.Mesh(glassShape, glassSkin);
  lens.position.set(0, 0.28, 0);
  tool.add(lens);

  // A fishing rod, held in both hands in front of it: a grip, a reel and a long thin rod.
  const rod = hold(body, [0, 0.45, 0.19]);
  add(rod, pill(0.018, 0.1), "tool", [0, 0.01, 0]);
  add(rod, tube(0.034, 0.034, 0.026), "pack", [0.036, 0.08, 0], { turn: [0, 0, side], rim: false });
  add(rod, ball(0.012), "flame", [0.054, 0.08, 0], small);
  add(rod, tube(0.0065, 0.0125, 0.56), "ring", [0, 0.36, 0], small);
  add(rod, ball(0.016), "flame", [0, 0.64, 0], small);
  anchors.tip.position.set(0, 0.645, 0);
  rod.add(anchors.tip);
  rod.visible = false;
  // A magnet, in a hand: a horseshoe, blue with white ends, that points where it pulls. It stands on its edge, so that both ends show from the side.
  const magnet = inHand(left);
  const shoe = hold(magnet, [0, 0, 0]);
  shoe.rotation.y = side;
  shoe.scale.setScalar(1.4);
  add(shoe, new THREE.TorusGeometry(0.078, 0.03, 12, 28, Math.PI), "flame", [0, 0.085, 0], { turn: [0, 0, Math.PI] });
  for (const x of [-1, 1]) {
    add(shoe, tube(0.03, 0.03, 0.07), "flame", [x * 0.078, 0.12, 0], small);
    add(shoe, tube(0.031, 0.031, 0.05), "light", [x * 0.078, 0.18, 0], small);
  }
  // A net, in a hand: a handle, a hoop, and the net itself hanging behind the hoop.
  const NET = { reach: 0.28, hoop: 0.105 };
  const net = inHand(left);
  add(net, pill(0.0125, NET.reach - NET.hoop), "tool", [0, (NET.reach - NET.hoop) / 2, 0]);
  add(net, new THREE.TorusGeometry(NET.hoop, 0.0115, 8, 36), "pack", [0, NET.reach, 0], small);
  const bagShape = new THREE.ConeGeometry(NET.hoop - 0.004, 0.17, 12, 3, true);
  geometries.add(bagShape);
  for (const skin of [bagSkin, meshSkin]) {
    const bag = new THREE.Mesh(bagShape, skin);
    bag.position.set(0, NET.reach, -0.085);
    bag.rotation.x = -side;
    net.add(bag);
  }
  anchors.hoop.position.set(0, NET.reach, 0);
  net.add(anchors.hoop);

  // The head: large, as in a cartoon.
  const head = hold(body, [0, 0.885, 0]);
  anchors.head.position.set(0, 0.34, 0.1);
  head.add(anchors.head);
  // A face a little longer than it is wide.
  const skull: [number, number, number] = [0.95, 1, 0.95];
  add(head, ball(0.29), "skin", [0, 0, 0], { scale: skull });
  for (const x of [-1, 1]) add(head, ball(0.055), "skin", [x * 0.268, -0.02, 0]);
  add(head, ball(0.032), "skin", [0, -0.02, 0.278], small);
  // Beard: the lower front of a slightly larger ball, from ear to ear, and a moustache across it.
  add(head, new THREE.SphereGeometry(0.3, 36, 18, side - 1.35, 2.7, 1.72, Math.PI - 1.72), "hair", [0, 0, 0], { scale: skull });
  add(head, pill(0.022, 0.1), "hair", [0, -0.068, 0.279], { turn: [0, 0, side], rim: false });
  // A smile inside the beard: it opens and closes when it speaks. And a round mouth, for when it is picked up.
  const smile = add(head, new THREE.TorusGeometry(0.05, 0.011, 8, 20, Math.PI), "light", [0, -0.1, 0.266], { turn: [0.42, 0, Math.PI], rim: false });
  const gasp = add(head, new THREE.TorusGeometry(0.024, 0.01, 8, 20), "light", [0, -0.128, 0.262], { turn: [0.42, 0, 0], rim: false });
  gasp.visible = false;
  const eyes = [-1, 1].map((x) => {
    const eye = add(head, ball(0.028), "frame", [x * 0.1, 0.035, 0.252], { scale: [1, 1.25, 0.6], rim: false });
    add(eye, ball(0.01), "light", [0.009, 0.011, 0.024], small);
    return eye;
  });
  // Brows: thick and nearly straight.
  const brows = [-1, 1].map((x) => add(head, pill(0.017, 0.074), "hair", [x * 0.102, 0.132, 0.256], { turn: [0, 0, side + x * 0.08], rim: false }));
  for (const x of [-1, 1]) {
    // Glasses: a thin ring with four sides, stood on its edge and drawn out sideways, is a
    // rectangular frame. An arm runs back from it to the ear.
    const rim = hold(head, [x * 0.104, 0.036, 0.283]);
    rim.rotation.y = x * 0.2;
    rim.scale.set(1.34, 1, 1);
    add(rim, new THREE.TorusGeometry(0.082, 0.0075, 8, 4), "frame", [0, 0, 0], { turn: [0, 0, Math.PI / 4], rim: false });
    add(head, pill(0.006, 0.17), "frame", [x * 0.237, 0.04, 0.165], { turn: [side, 0, x * 0.34], rim: false });
  }
  add(head, pill(0.007, 0.018), "frame", [0, 0.05, 0.292], { turn: [0, 0, side], rim: false });
  // Hair: short at the sides and the back (a close dark cap), and a full mop of curls on top
  // that stands up and comes forward over the forehead.
  add(head, new THREE.SphereGeometry(0.297, 36, 18, side + 1.12, Math.PI * 2 - 2.24, 0, 1.62), "hair", [0, 0, 0], { scale: skull });
  // And down the back of the head, behind the ears: it is seen from behind when it turns round or climbs.
  add(head, new THREE.SphereGeometry(0.2915, 30, 10, side * 3 - 1.3, 2.6, 1.56, 0.74), "hair", [0, 0, 0], { scale: skull });
  const curl = new THREE.SphereGeometry(1, 18, 14);
  for (let index = 0; index < 44; index += 1) {
    const t = (index + 0.5) / 44;
    const down = Math.acos(1 - t * 0.6);
    const around = index * 2.399963;
    const [x, y, z] = [Math.sin(down) * Math.cos(around), Math.cos(down), Math.sin(down) * Math.sin(around)];
    // Keep the face clear, but let the curls come down over the top of the forehead.
    if (z > 0.42 && y < 0.6) continue;
    const size = (0.088 + ((index * 7) % 5) * 0.01) * (y > 0.62 ? 1.14 : 0.84);
    const lock = add(head, curl, "hair", [x * 0.238, y * 0.28 + 0.058, z * 0.238 + 0.016], { scale: [size, size, size] });
    // The very top of the mop is under the detective's cap.
    if (y > 0.8) piece("mop", lock);
  }
  // The detective's cap, sitting on the mop: a round crown with a band, a peak at the front and one at the back, and a button on top.
  const cap = piece("cap", hold(head, [0, 0.335, 0.012]));
  add(cap, new THREE.SphereGeometry(0.255, 28, 12, 0, Math.PI * 2, 0, side), "top", [0, 0, 0], { scale: [1, 0.74, 1.04] });
  add(cap, new THREE.CircleGeometry(0.255, 28), "trim", [0, 0, 0], { turn: [side, 0, 0], scale: [1, 1.04, 1], rim: false });
  add(cap, new THREE.TorusGeometry(0.256, 0.018, 8, 40), "band", [0, 0.016, 0], { turn: [side, 0, 0], scale: [1, 1.04, 1], rim: false });
  for (const z of [-1, 1]) add(cap, ball(0.12), "trim", [0, 0.004, z * 0.25], { scale: [1.25, 0.2, 1], turn: [z * 0.2, 0, 0] });
  add(cap, ball(0.03), "band", [0, 0.19, 0], small);

  // The jetpack, on its back: two tanks that show past the arms, a nozzle under each, and a
  // flame. It is folded away (no size at all) until it flies.
  const pack = hold(body, [0, 0.45, -0.17]);
  add(pack, box(0.3, 0.16, 0.06), "tool", [0, 0.02, 0.04]);
  const flames = [-1, 1].map((x) => {
    add(pack, pill(0.07, 0.17), "pack", [x * 0.2, 0.03, 0]);
    add(pack, ball(0.05), "flame", [x * 0.2, 0.16, 0], { scale: [1, 0.6, 1] });
    add(pack, tube(0.036, 0.058, 0.06), "tool", [x * 0.2, -0.16, 0]);
    const flame = hold(pack, [x * 0.2, -0.19, 0]);
    add(flame, new THREE.ConeGeometry(0.05, 0.3, 16), "flame", [0, -0.15, 0], { turn: [Math.PI, 0, 0], rim: false });
    add(flame, new THREE.ConeGeometry(0.026, 0.17, 12), "light", [0, -0.085, 0], { turn: [Math.PI, 0, 0], rim: false });
    return flame;
  });
  pack.scale.setScalar(0.001);
  pack.visible = false;

  // What must stay in the picture when it leans or reaches: balls round the head and its hair (and round the cap or the
  // helmet when it wears one), and round the glass, the hoop, the rod's tip, the magnet and the jetpack while they are out.
  const bulk: { at: THREE.Object3D; reach: number; on: () => boolean }[] = [
    { at: mark(head, [0, 0.03, 0]), reach: 0.335, on: () => true },
    { at: mark(head, [0, 0.2, 0.01]), reach: 0.335, on: () => true },
    { at: cap, reach: 0.275, on: () => cap.visible },
    ...[-1, 1].map((z) => ({ at: mark(cap, [0, 0.004, z * 0.25]), reach: 0.16, on: () => cap.visible })),
    { at: helmet, reach: 0.432, on: () => helmet.visible },
    { at: lens, reach: 0.155, on: () => tool.visible },
    { at: anchors.hoop, reach: NET.hoop + 0.016, on: () => net.visible },
    { at: anchors.tip, reach: 0.02, on: () => rod.visible },
    { at: mark(shoe, [0, 0.1, 0]), reach: 0.15, on: () => magnet.visible },
    ...[-1, 1].map((x) => ({ at: mark(pack, [x * 0.2, 0.03, 0]), reach: 0.16, on: () => pack.visible })),
    ...flames.map((flame) => ({ at: mark(flame, [0, -0.15, 0]), reach: 0.2, on: () => pack.visible })),
  ];

  const tints = { ink: new THREE.Color("#f3f3f1"), accent: new THREE.Color("#5ab0ff") };
  let outfit: Outfit = OUTFITS[0];
  /** Shows the pieces of the outfit that is worn, in its colours. */
  const dress = () => {
    const wears = WEARS[outfit].split(" ");
    for (const item of pieces) item.object.visible = wears.includes(item.name);
    const cloth = CLOTH[outfit];
    for (const ink of DYED) {
      const colour = cloth[ink] ?? TINT[ink];
      if (colour === "blue") shaded[ink].color.copy(tints.accent);
      else if (colour === "deep") shaded[ink].color.copy(tints.accent).multiplyScalar(0.62);
      else shaded[ink].color.set(colour);
    }
  };
  dress();

  let clock = -1;
  /** Which hand has taken each thing that goes in a hand, from when it comes out until it is put away. */
  const taking = { mic: right, magnet: left, net: left };
  const pose = (now: MascotPose) => {
    const time = now.time;
    const passed = clock < 0 ? 1 : Math.min(0.05, Math.max(0, time - clock));
    const follow = clock < 0 ? 1 : 1 - Math.exp(-passed * 14);
    clock = time;
    const swing = Math.sin(now.phase) * 0.8 * now.stride;
    const toss = now.toss ?? 0;
    const lob = now.lob ?? 0;
    const kick = now.kick ?? 0;
    const fly = now.fly ?? 0;
    const climbing = now.climbing ?? 0;
    const rung = now.rung ?? 0;
    const typing = now.typing ?? 0;
    const float = now.float ?? 0;
    const fishing = now.rod ?? 0;
    const pulling = now.magnet ?? 0;
    const lift = now.lift ?? 0.9;
    const netting = now.net ?? 0;
    const held = now.held ?? 0;
    const sway = Math.min(1, Math.max(-1, now.sway ?? 0));
    const chute = now.chute ?? 0;
    // One thing to type on gives way to the next.
    for (const key of DEVICES) {
      const goal = key === (now.device ?? "keys") ? typing : 0;
      using[key] = Math.abs(goal - using[key]) < 0.004 ? goal : mix(using[key], goal, follow);
    }
    // The net: out, raised in front of it, brought down (the arm first, then the hoop with a turn of the hand), held down, lifted again.
    const out = rise(0, 0.07, netting) * (1 - rise(0.92, 1, netting));
    const lifted = rise(0.04, 0.2, netting);
    const struck = rise(0.26, 0.36, netting);
    const flicked = rise(0.3, 0.4, netting);
    const back = rise(0.66, 0.86, netting);
    const lunge = struck * (1 - back) * out;
    // Flying, it leans into its turn; with its net out it flies more upright, so that its head stays in the picture.
    const lean = (now.lean ?? 0) * (1 - out * 0.65);
    // The magnet and the net go in the arm on its far side; the microphone in its right hand. While that hand has the magnifier up, the other takes them.
    const far = (now.side ?? 1) < 0 ? right : left;
    const free = (shoulder: THREE.Group) => (shoulder === right && now.raise > 0.3 ? left : shoulder);
    if (pulling <= 0.02) taking.magnet = free(far);
    if (out <= 0.02) taking.net = free(far);
    if (using.mic <= 0.02) taking.mic = free(right);
    // And if the right hand is already busy with one of them, the magnifier waits.
    const raise = now.raise * (1 - Math.max(taking.magnet === right ? pulling : 0, taking.net === right ? out : 0, taking.mic === right ? using.mic : 0));
    // In the air or picked up, it swings about its head: its feet trail behind.
    const loose = Math.max(float, chute, held);
    const swung = -sway * (0.34 * held + 0.2 * chute + 0.1 * float) + Math.sin(time * 1.6) * 0.035 * Math.max(float, chute);

    // The arms: how far each is swung forward (x: 0 hangs, -1.57 points ahead, -3.14 straight up) and out from its side (z).
    let leftX = swing * 0.8 - drawBack(toss) * 3.5 - letGo(toss) * 1.15;
    let leftZ = mix(0.14, 2.5 + Math.sin(time * 9) * 0.32, now.wave);
    let rightX = -swing * 0.8;
    let rightZ = -0.14;
    const reach = (shoulder: THREE.Group, amount: number, x: number, away: number) => {
      if (shoulder === left) {
        leftX = mix(leftX, x, amount);
        leftZ = mix(leftZ, away, amount);
      } else {
        rightX = mix(rightX, x, amount);
        rightZ = mix(rightZ, -away, amount);
      }
    };
    // Typing: both hands out over the keyboard, going up and down in turn.
    const tap = (offset: number) => -1.02 + Math.sin(time * 19 + offset) * 0.13 + Math.sin(time * 7.3 + offset * 2) * 0.05;
    reach(left, using.keys, tap(0), -0.24);
    reach(right, using.keys, tap(Math.PI), -0.24);
    // On the phone: both hands round it, the thumbs going.
    const thumb = (offset: number) => Math.sin(time * 23 + offset) * 0.04;
    reach(left, using.phone, -1.2 + thumb(0), -0.5);
    reach(right, using.phone, -1.2 + thumb(2.4), -0.5);
    // On the joystick: the right hand works the stick, the left taps the button.
    const tilt = { x: Math.sin(time * 5.3) * 0.7 + Math.sin(time * 8.9) * 0.3, y: Math.cos(time * 4.1) * 0.6 + Math.sin(time * 7.7) * 0.4 };
    const press = Math.max(0, Math.sin(time * 13)) ** 2;
    reach(right, using.stick, -1.27 - tilt.y * 0.09, -0.41 - tilt.x * 0.1);
    reach(left, using.stick, -1.4 + press * 0.23, -0.46);
    // On the one large button: both fists go up, it rises on its toes, and they come down on it.
    const beat = (time * 1.35) % 1;
    const up = rise(0, 0.4, beat) * (1 - rise(0.46, 0.55, beat));
    const hit = rise(0.5, 0.55, beat) * (1 - rise(0.62, 0.95, beat));
    for (const shoulder of [left, right]) reach(shoulder, using.button, mix(-1.22, -2.5, up), mix(-0.48, -0.02, up));
    // Into the microphone: one hand holds it up under its mouth, the other talks along.
    const talk = using.mic * (0.5 + 0.5 * Math.sin(time * 15) * Math.sin(time * 3.7 + 1));
    reach(taking.mic, using.mic, -1.6 + Math.sin(time * 2.9) * 0.03, -0.75);
    reach(other(taking.mic), using.mic, -0.55 + Math.sin(time * 3.1) * 0.28, 0.4 + Math.sin(time * 2.3) * 0.18);
    // Flying, the left arm is out for balance. On a ladder, the hands reach up in turn.
    leftZ = mix(leftZ, 0.6 + Math.sin(time * 5) * 0.06, fly * (1 - climbing));
    leftX = mix(leftX, -2.45 - Math.sin(rung) * 0.42, climbing);
    rightX = mix(rightX, -2.45 + Math.sin(rung) * 0.42, climbing);
    // Under balloons: the left hand is up at their strings.
    reach(left, float, 0.15, 2.5 + Math.sin(time * 1.9) * 0.04 - swung);
    reach(right, float, 0.1, 0.4 + swung);
    // The magnifier is held up in the right hand.
    rightX = mix(rightX, -1.45, raise);
    rightZ = mix(rightZ, -0.14, raise);
    // Underarm: back first, then up and forward.
    rightX += drawBack(lob) * 0.95 - letGo(lob) * 1.7;
    // The rod: both hands on its grip, in front of it.
    reach(left, fishing, -0.95 + Math.sin(time * 2.6) * 0.03, -0.62);
    reach(right, fishing, -0.95 + Math.sin(time * 2.6) * 0.03, -0.62);
    // The magnet: the arm holds it out, a little above level; the hand points it higher.
    reach(taking.magnet, pulling, -(side + Math.min(0.55, lift) - Math.max(0, lift - 0.55) * 0.5) + Math.sin(time * 41) * 0.014, 0.06);
    // The net.
    reach(taking.net, out, mix(mix(mix(-0.4, -2, lifted), -0.3, struck), -1, back), 0.05);
    // Under a parachute: a hand up at each strap. Picked up: the arms hang out from its sides, and swing.
    reach(left, chute, 0.2, 2.55 - swung);
    reach(right, chute, 0.2, 2.55 + swung);
    const dangle = Math.sin(time * 7.5) * (0.08 + Math.abs(sway) * 0.16);
    reach(left, held, 0.12 + dangle, 0.55 - swung * 1.3 + dangle);
    reach(right, held, 0.12 - dangle, 0.55 + swung * 1.3 - dangle);
    left.rotation.x = leftX;
    left.rotation.z = leftZ;
    right.rotation.x = rightX;
    right.rotation.z = rightZ;

    // The legs. Flying, they hang back and sway; on a ladder, the feet step up in turn; in the air or picked up, they dangle; under the net, it steps out.
    const hang = (offset: number) => 0.34 + Math.sin(time * 6 + offset) * 0.09;
    const trail = (offset: number) => 0.12 + Math.sin(time * (3.2 + held * 5) + offset) * (0.1 + held * 0.2);
    const step = (leg: number, offset: number, forward: number) => {
      const walking = leg === 0 ? swing + drawBack(kick) * 0.6 - letGo(kick) * 1.3 : -swing;
      return mix(mix(mix(mix(walking, hang(offset), fly), -0.5 + (leg === 0 ? 1 : -1) * Math.sin(rung) * 0.5, climbing), trail(offset * 1.5), loose), forward, lunge * (1 - fly));
    };
    legs[0].rotation.x = step(0, 0, -0.42);
    legs[1].rotation.x = step(1, 1.4, 0.3);
    for (const leg of legs) leg.rotation.z = loose * (-swung * 1.2 + Math.sin(time * 2.7) * 0.05);

    // What it types on.
    for (const key of DEVICES) show(device[key], using[key]);
    if (phone.visible) phone.position.y = 0.47 + Math.sin(time * 23) * 0.003;
    if (pad.visible) {
      stick.rotation.set(-0.5 + tilt.y * 0.3, 0, -tilt.x * 0.34);
      tapped.scale.y = 1 - press * 0.55;
    }
    if (buzzer.visible) dome.scale.y = 0.5 - hit * 0.28;
    if (mic.visible) point(mic, taking.mic, 0.85, taking.mic === right ? -0.24 : 0.24);
    // The rod points up and ahead, higher the higher its mark is, and gives a little, like a rod with a line on it.
    show(rod, fishing);
    if (rod.visible) rod.rotation.set(side - Math.min(1.3, Math.max(0.8, lift)) + Math.sin(time * 2.6) * 0.035, 0, Math.sin(time * 1.7) * 0.03);
    // The magnet points at its mark, and trembles as it pulls.
    show(magnet, pulling);
    if (magnet.visible) point(magnet, taking.magnet, side - Math.min(1.05, Math.max(0.1, lift)) + Math.sin(time * 37) * 0.035, Math.sin(time * 43) * 0.03);
    // The net: its handle points up and a little ahead when raised, ahead and down when it has come down.
    show(net, out);
    if (net.visible) point(net, taking.net, mix(mix(0.45, 2.4, flicked), 0.55, back));
    harness.visible = chute > 0.02;
    // The helmet's ring and glint face the visitor, however the figure has turned.
    if (helmet.visible) helmet.rotation.y = -group.rotation.y;

    // The face. It speaks into the microphone; picked up, its mouth is round, its brows are up, and its eyes are wide and do not blink.
    const startled = held > 0.5;
    smile.visible = !startled;
    gasp.visible = startled;
    smile.scale.set(1 - talk * 0.3, 1 + talk * 1.1, 1);
    const wide = 1 + held * 0.32;
    const blink = !startled && time % 4.2 < 0.13 ? 0.12 : 1;
    for (const eye of eyes) eye.scale.set(wide, 1.25 * blink * wide, 0.6);
    for (const brow of brows) brow.position.y = 0.132 + held * 0.03;

    body.rotation.x = letGo(kick) * -0.13 + letGo(toss) * 0.1 + fly * (0.16 + Math.abs(lean) * 0.2) + using.button * hit * 0.07 + lunge * (0.22 - fly * 0.11);
    // The jetpack comes out as it starts to fly; its flames flicker, and grow as it flies harder.
    pack.visible = fly > 0.01;
    pack.scale.setScalar(Math.max(0.001, Math.min(1, fly * 1.5)));
    flames.forEach((flame, index) => {
      const flicker = 0.75 + Math.sin(time * 37 + index * 2) * 0.14 + Math.sin(time * 23 + index) * 0.11;
      flame.scale.set(1, Math.max(0.001, Math.min(1, fly * 2 - 0.7)) * flicker * (1 + Math.abs(lean) * 0.5), 1);
    });
    // The cape streams out behind it when it flies, and lifts a little as it walks.
    cloak.rotation.x = fly * 0.75 + now.stride * 0.12 + Math.sin(time * 2.2) * 0.03 + loose * 0.22;
    cloak.rotation.z = -lean * 0.25 * fly - swung * 0.8;
    tool.rotation.x = -right.rotation.x;
    tool.scale.setScalar(Math.max(0.001, Math.min(1, raise * 1.6)));
    tool.visible = raise > 0.004;
    body.position.y = Math.abs(Math.sin(now.phase)) * 0.022 * now.stride + now.hop + Math.abs(Math.sin(rung)) * 0.012 * climbing + using.button * up * 0.05 + lunge * 0.03 + (1 - Math.cos(swung)) * 1.05;
    body.rotation.z = Math.sin(now.phase) * 0.05 * now.stride - lean * 0.3 * fly + Math.sin(rung) * 0.04 * climbing + swung;
    // Flying, it leans about its chest and not about its feet, so that its head stays in the picture. Swinging, about its head.
    body.position.x = Math.sin(-lean * 0.3 * fly) * 0.62 + Math.sin(swung) * 1.05;
    body.scale.y = 1 + Math.sin(time * 1.7) * 0.008;
    head.rotation.set(now.pitch + using.phone * 0.22 + using.button * (hit * 0.12 - up * 0.08) - lunge * 0.1, now.yaw, Math.sin(time * 0.9) * 0.025 + Math.sin(now.phase) * 0.03 * now.stride - swung * 0.5);
  };

  /** A drawn outline of this width, in the units of the scene. None at 0, which is how it starts. */
  const setOutline = (width: number) => {
    grow.value = width;
    const on = width > 0;
    if (on === drawn) return;
    drawn = on;
    rims ??= outlined.map((mesh) => {
      const rim = new THREE.Mesh(mesh.geometry, rimSkin);
      mesh.add(rim);
      return rim;
    });
    for (const rim of rims) rim.visible = on;
  };

  return {
    group,
    head,
    lens,
    anchors,
    /** How far the net's hoop reaches from its middle. */
    hoop: NET.hoop,
    /** What must stay in the picture: each is a ball of this reach (in its own measure) round a place, counted while it is on. */
    bulk,
    pose,
    setOutline,
    setColours(colours: Colours) {
      tints.ink.set(colours.ink);
      tints.accent.set(colours.accent);
      rimSkin.color.copy(tints.ink);
      glassSkin.color.copy(tints.accent);
      bagSkin.color.copy(tints.ink);
      meshSkin.color.copy(tints.ink);
      bubbleSkin.color.copy(tints.ink);
      // The magnifier's frame is the colour of the page's text. The flame, and every blue thing it holds, is the site's blue.
      shaded.ring.color.copy(tints.ink);
      shaded.flame.color.copy(tints.accent);
      shaded.cape.color.copy(tints.accent);
      // The light from behind: on a dark page it lifts what is dark, most at its edges; on a light page it shades the edges of what is nearly white.
      const paper = new THREE.Color(colours.paper);
      const dark = paper.r * 0.2126 + paper.g * 0.7152 + paper.b * 0.0722 < 0.2;
      const rim = dark ? RIM_ON.dark : RIM_ON.light;
      rimLight.rimColor.value.set(rim.colour);
      rimLight.rimPale.value.set(rim.pale);
      rimLight.rimFill.value.set(rim.fill);
      rimLight.rimSet.value.set(...rim.set);
      dress();
    },
    /** Puts another outfit on it. */
    setOutfit(next: Outfit) {
      outfit = next;
      dress();
    },
    dispose() {
      geometries.forEach((geometry) => geometry.dispose());
      for (const ink of inks) shaded[ink].dispose();
      rimSkin.dispose();
      glassSkin.dispose();
      bubbleSkin.dispose();
      bagSkin.dispose();
      meshSkin.dispose();
      bands.dispose();
    },
  };
}

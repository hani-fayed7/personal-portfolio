import * as THREE from "three";
import { FontLoader, type FontData } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { brandMarks, jamLayers } from "@/components/icons/brand-marks";
import type { Stop, StopKind, StopSkill } from "./content";
import type { Kit, Palette } from "./kit";
import { measureName } from "./name";

// One object per stop, drawn in code. Each stands on the ground at y = 0, faces +z and is about
// four units wide. `parts` are the pieces that come together when the visitor arrives.

export type Model = {
  group: THREE.Group;
  parts: THREE.Object3D[];
  /** Small movement while the camera is there. `lit` goes from 0 to 1 on arrival. */
  tick?: (time: number, lit: number) => void;
  /** Pieces that can be pressed, by id. */
  targets?: Map<string, THREE.Object3D>;
  repaint?: (palette: Palette) => void;
};

type Build = (kit: Kit, stop: Stop, palette: Palette) => Model;

/** Each piece gets a holder, so arriving can move the holder while `tick` moves the piece. */
const finish = (pieces: THREE.Object3D[], extra: Omit<Model, "group" | "parts"> = {}): Model => {
  const parts = pieces.map((piece) => bundle(piece));
  const group = new THREE.Group();
  if (parts.length) group.add(...parts);
  return { group, parts, ...extra };
};
const bundle = (...children: THREE.Object3D[]) => {
  const group = new THREE.Group();
  if (children.length) group.add(...children);
  return group;
};

/** The name in the site's own font. A name with letters the font does not have gets none: the page then keeps it as text. */
export function makeLetters(kit: Kit, text: string, font: FontData, size: number, depth: number) {
  const face = new FontLoader().parse(font);
  const scale = size / face.data.resolution;
  const letters: THREE.Mesh[] = [];
  const { width, complete } = measureName(text, font);
  let last = -1;
  let x = 0;
  for (const letter of complete ? text : "") {
    if (letter.trim()) {
      const geometry = kit.keep(
        new TextGeometry(letter, { font: face, size, depth, curveSegments: 10, bevelEnabled: true, bevelSize: size * 0.012, bevelThickness: size * 0.02, bevelSegments: 3 }),
      );
      const mesh = new THREE.Mesh(geometry, kit.blue);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.x = x;
      if (letter === "y") last = letters.length;
      letters.push(mesh);
    }
    x += face.data.glyphs[letter].ha * scale;
  }
  x = width * size;
  for (const mesh of letters) mesh.position.x -= x / 2;
  // Where the tail of the last "y" ends (its flat bar runs from 0.09 to 0.2 under the line). A name
  // without a "y" starts the line under its last letter.
  const tail = last < 0 ? new THREE.Vector3(x / 2 - size * 0.3, -size * 0.2, 0) : new THREE.Vector3(letters[last].position.x + size * 0.25, -size * 0.145, 0);
  return { letters, width: x, tail };
}

const windowFrame = (kit: Kit, w: number, h: number) => {
  const frame = bundle(kit.box(w, h, 0.18, kit.body, 0, h / 2, 0, 0.09), kit.box(w, 0.32, 0.2, kit.pale, 0, h - 0.16, 0.01, 0.06));
  [0, 1, 2].forEach((index) => frame.add(kit.ball(0.055, index ? kit.body : kit.blue, -w / 2 + 0.2 + index * 0.18, h - 0.16, 0.12)));
  return frame;
};

const about: Build = (kit, stop) => {
  const w = 2.5;
  const h = 3.1;
  const parts: THREE.Object3D[] = [kit.box(w + 0.24, h + 0.24, 0.16, kit.body, 0, h / 2 + 0.35, 0, 0.08)];
  const photo = kit.keep(new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  if (stop.image) {
    const texture = kit.keep(
      new THREE.TextureLoader().load(stop.image, (loaded) => {
        // Fill the frame without stretching the picture.
        const picture = loaded.image as HTMLImageElement;
        const have = picture.width / picture.height;
        const want = w / h;
        if (have > want) loaded.repeat.set(want / have, 1);
        else loaded.repeat.set(1, have / want);
        loaded.offset.set((1 - loaded.repeat.x) / 2, (1 - loaded.repeat.y) * 0.75);
      }),
    );
    texture.colorSpace = THREE.SRGBColorSpace;
    photo.map = texture;
  }
  const plate = new THREE.Mesh(kit.keep(new THREE.PlaneGeometry(w, h)), photo);
  plate.position.set(0, h / 2 + 0.35, 0.09);
  parts.push(plate);
  // The corner brackets of the original site.
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const corner = bundle(kit.box(0.6, 0.09, 0.09, kit.blue, -x * 0.26, 0, 0, 0.03), kit.box(0.09, 0.6, 0.09, kit.blue, 0, -y * 0.26, 0, 0.03));
      corner.position.set(x * (w / 2 + 0.36), h / 2 + 0.35 + y * (h / 2 + 0.3), 0.18);
      parts.push(corner);
    }
  parts.push(kit.box(1.7, 0.16, 1, kit.pale, 0, 0.08, 0, 0.05));
  return finish(parts);
};

/** A card payment. */
const payment: Build = (kit) => {
  const terminal = bundle(kit.box(1.7, 2.7, 0.5, kit.body, 0, 0, 0, 0.16), kit.box(1.36, 0.85, 0.06, kit.ink, 0, 0.72, 0.25, 0.05));
  const bar = kit.box(0.9, 0.12, 0.04, kit.blue, 0, 0.72, 0.29, 0.02);
  terminal.add(bar);
  const keys = bundle();
  for (let row = 0; row < 4; row += 1)
    for (let column = 0; column < 3; column += 1)
      keys.add(kit.box(0.34, 0.22, 0.12, row === 3 && column === 2 ? kit.blue : kit.pale, -0.45 + column * 0.45, 0.02 - row * 0.32, 0.28, 0.05));
  terminal.rotation.x = -0.32;
  keys.rotation.x = -0.32;
  terminal.position.set(-0.35, 1.5, 0);
  keys.position.set(-0.35, 1.5, 0);
  const card = bundle(kit.box(1.9, 1.2, 0.07, kit.blue, 0, 0, 0, 0.03), kit.box(0.34, 0.26, 0.03, kit.body, -0.55, 0.1, 0.04, 0.02), kit.box(1.9, 0.18, 0.02, kit.ink, 0, 0.42, 0.035, 0.01));
  card.rotation.set(-0.3, -0.25, 0.12);
  const coins = [3, 5, 2].map((count, stack) => {
    const pile = bundle();
    for (let index = 0; index < count; index += 1) pile.add(kit.tube(0.36, 0.11, index % 2 ? kit.pale : kit.body, 0, 0.06 + index * 0.13, 0));
    pile.position.set(1.15 + stack * 0.72 - (stack === 2 ? 1.05 : 0), 0, stack === 2 ? 1.25 : 0.55);
    return pile;
  });
  return finish([terminal, keys, card, ...coins], {
    tick(time, lit) {
      const slide = lit * (0.5 + 0.5 * Math.sin(time * 1.1));
      card.position.set(1.65 - slide * 0.55, 1.75, 0.35);
      bar.scale.x = 0.25 + slide * 0.75;
    },
  });
};

/** Mobile apps, admin portals and APIs. */
const apps: Build = (kit) => {
  const portal = windowFrame(kit, 3.3, 2.3);
  portal.position.set(-0.55, 0.35, -0.7);
  [0.6, 1.05, 0.75, 1.3].forEach((height, index) => portal.add(kit.box(0.34, height, 0.12, index === 3 ? kit.blue : kit.pale, -1.1 + index * 0.5, 0.25 + height / 2, 0.12, 0.03)));
  portal.add(kit.box(0.8, 1.35, 0.06, kit.pale, 1.1, 1, 0.1, 0.04));
  const stand = kit.box(1.4, 0.35, 0.8, kit.body, -0.55, 0.17, -0.7);
  const phone = (x: number, z: number, turn: number, height: number) => {
    const body = bundle(kit.box(1.3, height, 0.16, kit.ink, 0, height / 2, 0, 0.14), kit.box(1.16, height - 0.16, 0.05, kit.body, 0, height / 2, 0.07, 0.08));
    body.position.set(x, 0, z);
    body.rotation.y = turn;
    return body;
  };
  const front = phone(1.35, 0.55, -0.28, 2.6);
  const rows = [0, 1, 2, 3].map((index) => {
    const row = kit.box(0.92, 0.36, 0.07, index === 1 ? kit.blue : kit.pale, 0, 2 - index * 0.48, 0.12, 0.05);
    front.add(row);
    return row;
  });
  return finish([stand, portal, front, phone(-1.95, 0.7, 0.35, 2.2)], {
    tick(time, lit) {
      rows.forEach((row, index) => (row.position.z = 0.12 + lit * 0.16 * Math.max(0, Math.sin(time * 1.6 - index * 0.8))));
    },
  });
};

/** Data moving from an old system into a new one. */
const migration: Build = (kit) => {
  const drums = (x: number, skin: THREE.Material) => {
    const stack = bundle();
    [0, 1, 2].forEach((index) => stack.add(kit.tube(0.85, 0.62, index === 1 ? skin : kit.body, 0, 0.32 + index * 0.72, 0)));
    stack.position.set(x, 0, 0);
    return stack;
  };
  const belt = bundle(kit.box(2.6, 0.16, 0.9, kit.pale, 0, 1.05, 0, 0.07), kit.box(0.14, 1, 0.6, kit.body, -0.8, 0.5, 0), kit.box(0.14, 1, 0.6, kit.body, 0.8, 0.5, 0));
  const crates = [0, 1, 2].map((index) => {
    const crate = kit.box(0.46, 0.46, 0.46, index === 1 ? kit.body : kit.blue, 0, 1.37, 0, 0.06);
    crate.userData.free = true;
    return crate;
  });
  return finish([drums(-2.05, kit.pale), drums(2.05, kit.blue), belt, bundle(...crates)], {
    tick(time) {
      crates.forEach((crate, index) => {
        const along = (time * 0.16 + index / 3) % 1;
        crate.position.x = -1.2 + along * 2.4;
        crate.scale.setScalar(Math.min(1, Math.min(along, 1 - along) * 8) || 0.001);
      });
    },
  });
};

/** Signing in: a form and a lock. */
const login: Build = (kit) => {
  const frame = windowFrame(kit, 3.6, 2.7);
  frame.position.set(-0.35, 0.3, -0.2);
  const field = (y: number) => kit.box(2.1, 0.36, 0.09, kit.pale, -0.35, y, 0, 0.06);
  const dots = [0, 1, 2, 3, 4].map((index) => kit.ball(0.06, kit.ink, -1.2 + index * 0.22, 1.42, 0.08));
  const button = kit.box(2.1, 0.42, 0.14, kit.blue, -0.35, 0.9, 0, 0.1);
  const arch = kit.wire([[-0.34, 0, 0], [-0.34, 0.42, 0], [-0.2, 0.68, 0], [0, 0.75, 0], [0.2, 0.68, 0], [0.34, 0.42, 0], [0.34, 0, 0]], 0.085, kit.ink);
  const shackle = bundle(arch);
  const lock = bundle(kit.box(1.15, 0.95, 0.42, kit.blue, 0, 0.48, 0, 0.1), kit.tube(0.12, 0.08, kit.body, 0, 0.52, 0.22), shackle);
  lock.children[1].rotation.x = Math.PI / 2;
  lock.position.set(1.75, 0, 0.75);
  lock.rotation.y = -0.3;
  return finish([frame, field(2), field(1.42), bundle(...dots), button, lock], {
    tick(time, lit) {
      const step = (time * 1.4) % 7;
      dots.forEach((dot, index) => (dot.visible = step > index));
      const open = lit * THREE.MathUtils.smoothstep(step, 5, 5.5) * (1 - THREE.MathUtils.smoothstep(step, 6.6, 7));
      shackle.position.y = 0.88 + open * 0.24;
    },
  });
};

/** A meeting room booking system. */
const meeting: Build = (kit) => {
  const table = bundle(kit.box(3, 0.16, 1.35, kit.body, 0, 0.98, 0, 0.08), kit.box(1.5, 0.9, 0.18, kit.pale, 0, 0.45, 0));
  table.position.z = 0.35;
  const chair = (x: number, z: number, turn: number) => {
    const seat = bundle(kit.box(0.56, 0.1, 0.56, kit.blue, 0, 0.56, 0, 0.04), kit.box(0.56, 0.72, 0.09, kit.blue, 0, 0.98, -0.26, 0.04), kit.tube(0.05, 0.5, kit.ink, 0, 0.28, 0), kit.tube(0.24, 0.05, kit.ink, 0, 0.03, 0));
    seat.position.set(x, 0, z);
    seat.rotation.y = turn;
    return seat;
  };
  const chairs = [-0.95, 0, 0.95].flatMap((x) => [chair(x, -0.75, 0), chair(x, 1.45, Math.PI)]);
  const calendar = bundle(kit.box(2.7, 1.75, 0.12, kit.body, 0, 0, 0, 0.07), kit.box(2.7, 0.3, 0.14, kit.ink, 0, 0.73, 0, 0.05));
  const days: THREE.Mesh[] = [];
  for (let row = 0; row < 3; row += 1)
    for (let column = 0; column < 6; column += 1) days.push(kit.box(0.33, 0.33, 0.06, kit.pale, -1.05 + column * 0.42, 0.3 - row * 0.42, 0.07, 0.04));
  calendar.add(...days);
  calendar.position.set(0, 2.55, -1.3);
  const legs = bundle(kit.box(0.1, 1.8, 0.1, kit.body, -1, 0.9, -1.35), kit.box(0.1, 1.8, 0.1, kit.body, 1, 0.9, -1.35));
  return finish([table, legs, calendar, ...chairs], {
    tick(time) {
      const booked = [2, 9, 13, 4, 16, 7];
      days.forEach((day, index) => (day.material = booked.slice(0, Math.floor(time * 1.1) % 7).includes(index) ? kit.blue : kit.pale));
    },
  });
};

/** Uploaded logos, kept once loaded. */
const uploaded = new Map<string, Promise<HTMLImageElement | null>>();
export function loadLogo(src: string) {
  const known = uploaded.get(src);
  if (known) return known;
  const loading = new Promise<HTMLImageElement | null>((done) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => done(null);
    image.src = src;
  });
  uploaded.set(src, loading);
  return loading;
}

/** A tool's logo on a white tile, or its first letters when there is no logo. */
function drawLogo(context: CanvasRenderingContext2D, skill: StopSkill, palette: Palette, image: HTMLImageElement | null) {
  const size = context.canvas.width;
  context.fillStyle = palette.body;
  context.fillRect(0, 0, size, size);
  if (image) {
    const fit = (size * 0.56) / Math.max(image.naturalWidth || 1, image.naturalHeight || 1);
    const [w, h] = [(image.naturalWidth || 1) * fit, (image.naturalHeight || 1) * fit];
    context.drawImage(image, (size - w) / 2, (size - h) / 2, w, h);
    return;
  }
  const name = skill.logo ?? "";
  const mark = brandMarks[name];
  const layers = name === "Jam" ? jamLayers : mark ? [{ d: mark.d, cutout: false }] : [];
  const span = name === "Jam" ? 64 : mark ? Number(mark.viewBox.split(" ")[2]) : 1;
  context.save();
  context.translate(size * 0.24, size * 0.24);
  context.scale((size * 0.52) / span, (size * 0.52) / span);
  for (const layer of layers) {
    context.fillStyle = layer.cutout ? palette.body : palette.ink;
    context.fill(new Path2D(layer.d));
  }
  context.restore();
  if (!layers.length) {
    context.fillStyle = palette.ink;
    context.font = `700 ${size * 0.34}px sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(skill.name.slice(0, 2), size / 2, size / 2);
  }
}

const skills: Build = (kit, stop, palette) => {
  const tools = (stop.skills ?? []).filter((skill) => skill.group !== "practices");
  const columns = Math.max(4, Math.ceil(Math.sqrt(tools.length)));
  const rows = Math.ceil(tools.length / columns);
  const gap = 1.02;
  const targets = new Map<string, THREE.Object3D>();
  const painters: ((next: Palette) => void)[] = [];
  const parts = tools.map((skill, index) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const context = canvas.getContext("2d")!;
    let colors = palette;
    let image: HTMLImageElement | null = null;
    const paint = () => drawLogo(context, skill, colors, image);
    paint();
    const texture = kit.keep(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    painters.push((next) => {
      colors = next;
      paint();
      texture.needsUpdate = true;
    });
    if (skill.image)
      void loadLogo(skill.image).then((loaded) => {
        image = loaded;
        paint();
        texture.needsUpdate = true;
      });
    const face = new THREE.Mesh(kit.keep(new THREE.PlaneGeometry(0.76, 0.76)), kit.keep(new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 })));
    face.receiveShadow = true;
    face.position.z = 0.172;
    const tile = bundle(kit.box(0.9, 0.9, 0.34, kit.body, 0, 0, 0, 0.1), face);
    tile.position.set((index % columns) * gap - ((columns - 1) * gap) / 2, 0.55 + (rows - 1 - Math.floor(index / columns)) * gap, 0);
    targets.set(skill.id, tile);
    return tile;
  });
  return finish(parts, { targets, repaint: (next) => painters.forEach((paint) => paint(next)) });
};

const training: Build = (kit, stop) => {
  const count = Math.max(1, stop.certificates?.length ?? 5);
  const plates = Array.from({ length: count }, (_, index) => {
    const middle = index - (count - 1) / 2;
    const seal = bundle(kit.tube(0.2, 0.07, kit.blue, 0, 0, 0), kit.box(0.13, 0.36, 0.03, kit.blue, -0.07, -0.26, -0.01, 0.01), kit.box(0.13, 0.36, 0.03, kit.blue, 0.09, -0.26, -0.01, 0.01));
    seal.children[0].rotation.x = Math.PI / 2;
    seal.position.set(0.55, 0.5, 0.09);
    const plate = bundle(
      kit.box(1.75, 1.35, 0.09, kit.body, 0, 0, 0, 0.05),
      kit.box(1.1, 0.12, 0.03, kit.ink, -0.15, 0.34, 0.05, 0.01),
      kit.box(0.75, 0.08, 0.03, kit.pale, -0.32, 0.08, 0.05, 0.01),
      kit.box(0.9, 0.08, 0.03, kit.pale, -0.25, -0.12, 0.05, 0.01),
      seal,
    );
    seal.position.set(0.58, -0.32, 0.09);
    plate.position.set(middle * 0.95, 1 + (index % 2) * 0.95, -Math.abs(middle) * 0.35 - (index % 2) * 0.5);
    plate.rotation.set(-0.12, -middle * 0.14, 0);
    return plate;
  });
  const rail = bundle(kit.box(4.7, 0.14, 0.9, kit.pale, 0, 0.07, 0), ...plates.flatMap((plate) => [kit.box(0.08, plate.position.y, 0.08, kit.body, plate.position.x, plate.position.y / 2, plate.position.z - 0.08)]));
  return finish([rail, ...plates], {
    tick(time, lit) {
      plates.forEach((plate, index) => (plate.rotation.y = -(index - (count - 1) / 2) * 0.14 + lit * 0.06 * Math.sin(time * 0.9 + index)));
    },
  });
};

/** An online shop. */
const cart: Build = (kit) => {
  const basket = bundle();
  const top: [number, number, number][] = [[-1.35, 2.15, -0.75], [1.35, 2.35, -0.85], [1.35, 2.35, 0.85], [-1.35, 2.15, 0.75]];
  const bottom: [number, number, number][] = [[-1, 1.05, -0.55], [1.05, 1.15, -0.6], [1.05, 1.15, 0.6], [-1, 1.05, 0.55]];
  const between = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const bar = (a: [number, number, number], b: [number, number, number], radius: number, skin: THREE.Material) => basket.add(kit.wire([a, between(a, b, 0.5), b], radius, skin));
  for (let side = 0; side < 4; side += 1) {
    const next = (side + 1) % 4;
    bar(top[side], top[next], 0.06, kit.blue);
    bar(bottom[side], bottom[next], 0.045, kit.body);
    const steps = side % 2 ? 3 : 6;
    for (let step = 0; step <= steps; step += 1) bar(between(top[side], top[next], step / steps), between(bottom[side], bottom[next], step / steps), 0.028, kit.body);
    bar(between(top[side], bottom[side], 0.5), between(top[next], bottom[next], 0.5), 0.028, kit.body);
  }
  const handle = kit.wire([[1.35, 2.35, -0.8], [1.8, 2.7, -0.75], [1.85, 2.72, 0], [1.8, 2.7, 0.75], [1.35, 2.35, 0.8]], 0.075, kit.blue);
  const chassis = bundle(kit.wire([[1.05, 1.12, 0.55], [1.15, 0.6, 0.55], [0.6, 0.42, 0.55], [-1.05, 0.42, 0.55]], 0.055, kit.body), kit.wire([[1.05, 1.12, -0.55], [1.15, 0.6, -0.55], [0.6, 0.42, -0.55], [-1.05, 0.42, -0.55]], 0.055, kit.body));
  const wheels = [[-0.95, 0.6], [0.95, 0.6], [-0.95, -0.6], [0.95, -0.6]].map(([x, z]) => {
    const wheel = kit.tube(0.2, 0.12, kit.ink, x, 0.2, z);
    wheel.rotation.x = Math.PI / 2;
    return wheel;
  });
  const goods = [kit.box(0.75, 0.8, 0.7, kit.pale, -0.5, 1.6, 0.05), kit.box(0.65, 1.1, 0.6, kit.body, 0.35, 1.78, -0.15), kit.box(0.5, 0.5, 0.5, kit.blue, 0.4, 1.45, 0.42)];
  return finish([basket, handle, chassis, bundle(...wheels), ...goods]);
};

/** A job application. Also the object of a job or project that has none of its own. */
const application: Build = (kit) => {
  const sheet = windowFrame(kit, 2.9, 3.3);
  sheet.position.set(-0.55, 0.2, -0.35);
  const face = kit.tube(0.38, 0.1, kit.blue, -1.4, 2.55, -0.2);
  face.rotation.x = Math.PI / 2;
  const lines = [kit.box(1.35, 0.16, 0.07, kit.ink, -0.1, 2.68, -0.23, 0.03), kit.box(0.95, 0.12, 0.07, kit.pale, -0.3, 2.42, -0.23, 0.03)];
  const checks = [1.85, 1.4, 0.95].map((y) => {
    const tick = kit.box(0.2, 0.2, 0.1, kit.blue, -1.62, y, -0.19, 0.04);
    return { tick, row: bundle(kit.box(0.32, 0.32, 0.08, kit.pale, -1.62, y, -0.23, 0.05), tick, kit.box(1.75, 0.14, 0.06, kit.pale, -0.3, y, -0.23, 0.03)) };
  });
  const bag = bundle(kit.box(1.75, 1.15, 0.6, kit.body, 0, 0.62, 0, 0.13), kit.box(1.77, 0.1, 0.62, kit.pale, 0, 0.75, 0, 0.03), kit.box(0.26, 0.3, 0.1, kit.blue, 0, 0.72, 0.31, 0.04), kit.wire([[-0.36, 1.16, 0], [-0.33, 1.42, 0], [0, 1.48, 0], [0.33, 1.42, 0], [0.36, 1.16, 0]], 0.065, kit.ink));
  bag.position.set(1.4, 0, 0.75);
  bag.rotation.y = -0.3;
  return finish([sheet, face, ...lines, ...checks.map((check) => check.row), bag], {
    tick(time) {
      const step = (time * 0.9) % 5;
      checks.forEach((check, index) => check.tick.scale.setScalar(THREE.MathUtils.smoothstep(step, index + 0.2, index + 0.5) || 0.001));
    },
  });
};

/** A rescue robot: a tracked chassis with cameras, sensors and a round scanner. */
const robot: Build = (kit) => {
  const track = (z: number) => {
    const side = bundle(
      kit.wire([[-1.25, 0.12, 0], [1.25, 0.12, 0], [1.62, 0.5, 0], [1.25, 0.88, 0], [-1.25, 0.88, 0], [-1.62, 0.5, 0]], 0.13, kit.ink, true),
      ...[-1.15, -0.38, 0.38, 1.15].map((x) => {
        const wheel = kit.tube(0.3, 0.3, kit.pale, x, 0.5, 0);
        wheel.rotation.x = Math.PI / 2;
        return wheel;
      }),
    );
    side.position.z = z;
    side.children[0].scale.z = 2;
    return side;
  };
  const chassis = kit.box(2.6, 0.5, 1.3, kit.body, 0, 0.95, 0, 0.1);
  const deck = bundle(kit.box(1.5, 0.45, 1, kit.pale, -0.25, 1.43, 0, 0.08), kit.box(0.5, 0.2, 0.5, kit.blue, -0.55, 1.75, 0, 0.05));
  const scanner = bundle(kit.tube(0.4, 0.2, kit.ink, 0, 0, 0), kit.tube(0.34, 0.16, kit.blue, 0, 0.18, 0), kit.box(0.1, 0.1, 0.5, kit.body, 0, 0.18, 0.14, 0.03));
  scanner.position.set(-0.55, 1.95, 0);
  const mast = bundle(kit.tube(0.07, 1.1, kit.body, 0, 0.55, 0));
  const head = bundle(kit.box(0.72, 0.42, 0.42, kit.body, 0, 0, 0, 0.1), kit.tube(0.14, 0.12, kit.ink, 0.38, 0, 0));
  head.children[1].rotation.z = Math.PI / 2;
  head.position.y = 1.2;
  mast.add(head);
  mast.position.set(0.75, 1.2, 0);
  const antenna = bundle(kit.tube(0.025, 1.2, kit.ink, 0, 0.6, 0), kit.ball(0.08, kit.blue, 0, 1.22, 0));
  antenna.position.set(-1.1, 1.2, -0.45);
  return finish([track(0.78), track(-0.78), chassis, deck, scanner, mast, antenna], {
    tick(time, lit) {
      scanner.rotation.y = time * 2.2 * lit;
      head.rotation.y = 0.55 * Math.sin(time * 0.8) * lit;
    },
  });
};

/** The end of the line: the site's magnifier, waiting for the bug. */
const magnifier: Build = (kit) => {
  const pad = bundle(kit.tube(2.1, 0.08, kit.body, 0, 0.04, 0), kit.ring(2.1, 0.05, kit.blue, 0, 0.09, 0));
  pad.children[1].rotation.x = Math.PI / 2;
  const glass = new THREE.Mesh(kit.keep(new THREE.CircleGeometry(1.12, 48)), kit.keep(new THREE.MeshBasicMaterial({ color: "#8cc3f5", transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })));
  const handle = bundle(kit.tube(0.11, 0.5, kit.ink, 0, -1.45, 0), kit.tube(0.2, 1.4, kit.blue, 0, -2.35, 0));
  const tool = bundle(kit.ring(1.2, 0.13, kit.ink, 0, 0, 0), glass, handle);
  handle.rotation.z = 0.7;
  const parts = [pad, tool];
  const model = finish(parts);
  // `caught` lays the glass down over the bug.
  model.group.userData.place = (caught: number, time: number) => {
    const lift = 1 - caught;
    tool.rotation.x = -Math.PI / 2 + lift * (1.12 + 0.05 * Math.sin(time * 1.3));
    tool.position.set(0, 0.42 + lift * 1.55, -lift * 0.7);
  };
  return model;
};

const blank: Build = () => finish([]);

export const builders: Record<StopKind, Build> = { opening: blank, about, payment, apps, migration, login, meeting, skills, training, cart, application, robot, contact: magnifier, general: application };

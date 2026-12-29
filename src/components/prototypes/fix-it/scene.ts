import * as THREE from "three";

// The opening's 3D: a dark space with two tall glowing openings shaped like pills, floating over
// a floor that mirrors them. One is calm and white: the site that works. The other is blue and
// unstable, and pieces of a page drift out of it: the site that is broken. Inside each, the
// outline of a page shows, tidy in one and scattered in the other. Scrolling flies the camera
// into the opening the visitor chose.

export type Way = "works" | "broken";

export type OpeningFrame = {
  time: number;
  /** 0 at the top of the page, 1 at the end of the opening's scroll. */
  progress: number;
  /** Which opening is chosen: 0 the working one, 1 the broken one, eased in between. */
  lean: number;
  /** Where the pointer is across and down the screen, from -1 to 1. */
  pointerX: number;
  pointerY: number;
  pointerOn: boolean;
};
export type OpeningResult = {
  /** Where to put each opening's label, in pixels from the host's top left corner. */
  works: { x: number; y: number };
  broken: { x: number; y: number };
  /** 0 to 1: how much of the screen the chosen opening's light fills. */
  flood: number;
};
export type Opening = { canvas: HTMLCanvasElement; frame: (input: OpeningFrame, host: HTMLElement) => OpeningResult; dispose: () => void };

const FOV = 40;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

const HELPERS = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
  }
  float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.02; a *= .5; } return v; }
  float pill(vec2 p, vec2 h) { p.y -= clamp(p.y, -(h.y - h.x), h.y - h.x); return length(p) - h.x; }
  float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
`;

const OPENING_VERTEX = /* glsl */ `
  uniform vec2 uSize;
  varying vec2 vP;
  void main() {
    // Measured from the opening's centre, in the scene's own units, however the sheet is stretched.
    vP = position.xy * uSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
// One flat sheet draws the opening, the light around it and (turned over) its picture in the floor.
const OPENING_FRAGMENT = /* glsl */ `
  uniform float uTime, uBroken, uPower, uMirror, uLift;
  uniform vec2 uHalf, uSize;
  varying vec2 vP;
  ${HELPERS}
  // The outline of a page: a heading and lines of text. Tidy, or knocked about.
  float page(vec2 p, float s) {
    float m = 0.;
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      vec2 b = vec2(.56 - .12 * mod(fi, 3.), .065) * s;
      vec2 c = vec2(0., .98 - fi * .37) * s;
      if (i == 0) { b = vec2(.62, .15) * s; c.y += .08 * s; }
      // Every line starts at the same left edge, as text does.
      c.x = -.66 * s + b.x;
      vec2 q = p - c;
      if (uBroken > .5) {
        float a = (hash(vec2(fi, 7.)) - .5) * 1.5 + sin(uTime * .5 + fi * 2.) * .06;
        q -= vec2(hash(vec2(fi, 3.)) - .5, (hash(vec2(fi, 5.)) - .5) * .7) * .7 * s;
        q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
      }
      m = max(m, smoothstep(.014, -.014, box(q, b, .05 * s)));
    }
    return m;
  }
  void main() {
    vec2 p = vP;
    float s = uHalf.x / 1.1;
    float flick = 1.;
    if (uBroken > .5) {
      // Now and then a band of the broken opening tears sideways, and its light stutters.
      float band = floor(p.y * 4.5 / s + 3.);
      float on = step(.84, hash(vec2(band, floor(uTime * 4.))));
      p.x += on * (hash(vec2(band, floor(uTime * 9.))) - .5) * .55 * s;
      flick = .86 + .14 * step(.25, hash(vec2(floor(uTime * 13.), 2.)));
    }
    float d = pill(p, uHalf);
    float soft = mix(.016, .3, uMirror) * s;
    float inside = smoothstep(soft, -soft, d);
    float fog = fbm(p * vec2(.8, .5) / s + vec2(0., -uTime * .07));
    float sheet = page(p, s);
    vec3 light;
    if (uBroken > .5) {
      light = mix(vec3(.0, .3, .75), vec3(.36, .7, 1.), clamp(fog * 1.25, 0., 1.));
      light += vec3(.55, .65, .7) * sheet * (.75 + .25 * step(.4, hash(vec2(floor(uTime * 7.), 5.))));
      light *= .9 + .1 * sin(p.y * 70. / s + uTime * 6.);
    } else {
      light = vec3(.86 + .14 * fog);
      light -= vec3(.2) * sheet;
    }
    float rim = smoothstep(.07 * s, 0., abs(d)) * .5;
    vec3 tint = uBroken > .5 ? vec3(.3, .62, 1.) : vec3(.95);
    float halo = exp(-max(d, 0.) * 1.35 / s) * .3 + exp(-max(d, 0.) * 5. / s) * .32;
    vec3 colour = (light * inside + tint * (halo * (1. - inside) + rim)) * uPower * flick;
    // In the floor the picture fades with its distance below the floor.
    float below = uLift + uHalf.y + vP.y;
    colour *= mix(1., exp(-below * .5) * .38, uMirror);
    // The light is gone before the sheet's own edge, so the edge never shows.
    vec2 reach = abs(vP) / (uSize * .5);
    colour *= smoothstep(1., .55, max(reach.x, reach.y));
    gl_FragColor = vec4(colour, 1.);
  }
`;

const FLOOR_VERTEX = /* glsl */ `
  varying vec3 vW;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.);
    vW = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;
// The floor: a field of dots that bulges around the pointer, and the light pooled under each opening.
const FLOOR_FRAGMENT = /* glsl */ `
  uniform vec3 uCam;
  uniform vec2 uBulge;
  uniform float uBulgePower;
  uniform vec4 uGlow;
  varying vec3 vW;
  void main() {
    vec2 p = vW.xz;
    vec2 away = p - uBulge;
    float push = uBulgePower * exp(-dot(away, away) / 7.);
    vec2 cell = fract((uBulge + away / (1. + push)) / .62) - .5;
    float dots = smoothstep(.085, .03, length(cell));
    float far = length(vW - uCam);
    vec3 colour = vec3(.42) * dots * exp(-far * .085);
    float a = exp(-length((p - vec2(uGlow.x, 0.)) * vec2(.5, .28))) * uGlow.z;
    float b = exp(-length((p - vec2(uGlow.y, 0.)) * vec2(.5, .28))) * uGlow.w;
    colour += vec3(.9) * a * .13 + vec3(.2, .5, 1.) * b * .2;
    gl_FragColor = vec4(colour, 1.);
  }
`;

const DUST_VERTEX = /* glsl */ `
  attribute float seed;
  uniform float uTime, uScale;
  varying float vFade;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * .07 + seed * 40.) * .7;
    p.y += sin(uTime * .09 + seed * 70.) * .4;
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_PointSize = clamp((1.2 + seed * 2.6) * uScale / -mv.z, 1., 26.);
    // The nearest ones are large and out of focus, so they are faint.
    vFade = (.2 + .45 * seed) * clamp(-mv.z / 5., .12, 1.);
    gl_Position = projectionMatrix * mv;
  }
`;
const DUST_FRAGMENT = /* glsl */ `
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - .5);
    gl_FragColor = vec4(vec3(.8, .88, 1.) * smoothstep(.5, .1, d) * vFade, 1.);
  }
`;

export function makeOpening(): Opening {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setClearColor("#050507", 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 200);
  const kept: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(item: T) => {
    kept.push(item);
    return item;
  };
  const added = { blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true } as const;

  const floorSkin = keep(
    new THREE.ShaderMaterial({
      ...added,
      vertexShader: FLOOR_VERTEX,
      fragmentShader: FLOOR_FRAGMENT,
      uniforms: { uCam: { value: new THREE.Vector3() }, uBulge: { value: new THREE.Vector2() }, uBulgePower: { value: 0 }, uGlow: { value: new THREE.Vector4() } },
    }),
  );
  const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(120, 120)), floorSkin);
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = 0;
  floor.frustumCulled = false;
  scene.add(floor);

  // Each opening: the sheet itself, and the same sheet turned over as its picture in the floor.
  const sheet = keep(new THREE.PlaneGeometry(1, 1));
  const makeOne = (broken: boolean) => {
    const skin = (mirror: number) =>
      keep(
        new THREE.ShaderMaterial({
          ...added,
          vertexShader: OPENING_VERTEX,
          fragmentShader: OPENING_FRAGMENT,
          uniforms: {
            uTime: { value: 0 },
            uBroken: { value: broken ? 1 : 0 },
            uPower: { value: 1 },
            uMirror: { value: mirror },
            uLift: { value: 0 },
            uHalf: { value: new THREE.Vector2(1.1, 2.25) },
            uSize: { value: new THREE.Vector2(1, 1) },
          },
        }),
      );
    const front = new THREE.Mesh(sheet, skin(0));
    const mirrored = new THREE.Mesh(sheet, skin(1));
    front.renderOrder = 2;
    mirrored.renderOrder = 1;
    scene.add(front, mirrored);
    return { front, mirrored };
  };
  const works = makeOne(false);
  const broken = makeOne(true);

  // Dust hangs in the space, so that moving through it can be felt.
  const DUST = 260;
  const spots = new Float32Array(DUST * 3);
  const seeds = new Float32Array(DUST);
  for (let index = 0; index < DUST; index += 1) {
    const r = (n: number) => {
      const v = Math.sin(index * 12.9898 + n * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    spots.set([(r(1) - 0.5) * 30, 0.3 + r(2) * 7.5, 14 - r(3) * 24], index * 3);
    seeds[index] = r(4);
  }
  const dustShape = keep(new THREE.BufferGeometry());
  dustShape.setAttribute("position", new THREE.BufferAttribute(spots, 3));
  dustShape.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));
  const dustSkin = keep(new THREE.ShaderMaterial({ ...added, vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT, uniforms: { uTime: { value: 0 }, uScale: { value: 400 } } }));
  const dust = new THREE.Points(dustShape, dustSkin);
  dust.renderOrder = 3;
  dust.frustumCulled = false;
  scene.add(dust);

  // Pieces of a page drift out of the broken opening.
  const BITS = 34;
  const bitSkin = keep(new THREE.MeshBasicMaterial({ ...added, color: "#ffffff", side: THREE.DoubleSide }));
  const bits = new THREE.InstancedMesh(sheet, bitSkin, BITS);
  bits.renderOrder = 4;
  bits.frustumCulled = false;
  scene.add(bits);
  const bit = new THREE.Object3D();
  const shade = new THREE.Color();

  const drawn = { w: 0, h: 0 };
  const eye = new THREE.Vector3();
  const aim = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const bulge = { x: 0, z: 4, power: 0 };

  return {
    canvas,
    frame(input, host) {
      const box = host.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
      const w = Math.max(2, Math.round(box.width * ratio));
      const h = Math.max(2, Math.round(box.height * ratio));
      if (w !== drawn.w || h !== drawn.h) {
        drawn.w = w;
        drawn.h = h;
        renderer.setSize(w, h, false);
      }
      const aspect = w / h;
      // On a tall screen the two openings stand closer together and are a little smaller.
      const narrow = aspect < 0.85;
      const size = narrow ? 0.8 : 1;
      const half = { x: 1.1 * size, y: 2.25 * size };
      const apart = narrow ? 1.45 : 3.3;
      const lift = 0.4;
      const centre = lift + half.y;
      const { time, lean } = input;

      for (const [one, x, power] of [
        [works, -apart, mix(1.12, 0.55, lean)],
        [broken, apart, mix(0.55, 1.12, lean)],
      ] as const) {
        // The sheet is much larger than the opening, to hold the light around it. The chosen one grows a little.
        const grow = 1 + (power - 0.55) * 0.09;
        const wide = half.x * 7;
        const tall = half.y * 3.6;
        one.front.position.set(x, centre, 0);
        one.front.scale.set(wide * grow, tall * grow, 1);
        one.mirrored.position.set(x, -centre, 0);
        one.mirrored.scale.set(wide * grow, -tall * grow, 1);
        for (const mesh of [one.front, one.mirrored]) {
          const uniforms = mesh.material.uniforms;
          uniforms.uTime.value = time;
          uniforms.uPower.value = power;
          uniforms.uLift.value = lift;
          uniforms.uHalf.value.set(half.x, half.y);
          uniforms.uSize.value.set(wide, tall);
        }
      }

      // The camera: both openings in view, the pointer nudging it; then into the chosen one.
      const fit = (apart + half.x + (narrow ? 0.45 : 1.7)) / (TAN * aspect);
      const far = Math.max(fit, (half.y * 2) / (0.46 * 2 * TAN));
      // The flight starts gently and gathers speed, so the light takes the screen over quickly at the end.
      const flight = clamp((input.progress - 0.05) / 0.9);
      const goal = mix(-apart, apart, lean);
      const still = 1 - smooth(0, 0.35, flight);
      eye.set(mix(input.pointerX * 0.9 * still, goal, smooth(0, 0.62, flight)), mix(centre + 0.3 - input.pointerY * 0.35 * still, centre, flight), mix(far, 0.6, Math.pow(flight, 1.7)));
      aim.set(mix(input.pointerX * 0.25 * still, goal, smooth(0, 0.55, flight)), mix(centre + (narrow ? 0.95 : 1.15), centre, smooth(0, 0.7, flight)), mix(0, -8, flight));
      camera.aspect = aspect;
      camera.position.copy(eye);
      camera.lookAt(aim);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      // The floor's dots bulge where the pointer is.
      let power = 0;
      if (input.pointerOn) {
        ray.setFromCamera(new THREE.Vector2(input.pointerX, -input.pointerY), camera);
        if (ray.ray.intersectPlane(ground, spot) && spot.distanceTo(eye) < 60) {
          bulge.x = mix(bulge.x, spot.x, 0.18);
          bulge.z = mix(bulge.z, spot.z, 0.18);
          power = 0.7;
        }
      }
      bulge.power = mix(bulge.power, power, 0.1);
      floorSkin.uniforms.uCam.value.copy(eye);
      floorSkin.uniforms.uBulge.value.set(bulge.x, bulge.z);
      floorSkin.uniforms.uBulgePower.value = bulge.power;
      floorSkin.uniforms.uGlow.value.set(-apart, apart, mix(1.1, 0.5, lean), mix(0.5, 1.1, lean));
      dustSkin.uniforms.uTime.value = time;
      dustSkin.uniforms.uScale.value = h * 0.011;

      for (let index = 0; index < BITS; index += 1) {
        const r = (n: number) => {
          const v = Math.sin(index * 91.7 + n * 37.3) * 43758.5453;
          return v - Math.floor(v);
        };
        const life = (time * (0.035 + r(1) * 0.04) + r(2)) % 1;
        const reach = 1.5 + r(3) * 5.5;
        bit.position.set(apart + (r(4) - 0.5) * half.x * 1.5 + (r(5) - 0.62) * life * reach, centre + (r(6) - 0.5) * half.y * 1.5 + (r(7) - 0.4) * life * 2.2, 0.1 + life * reach);
        bit.rotation.set(r(8) * 6 + time * (r(9) - 0.5) * 0.7, r(10) * 6 + time * (r(11) - 0.5) * 0.9, r(12) * 6);
        const long = r(13) > 0.45;
        bit.scale.set((long ? 0.34 : 0.13) * size, (long ? 0.06 : 0.13) * size, 1);
        bit.updateMatrix();
        bits.setMatrixAt(index, bit.matrix);
        const glow = Math.sin(life * Math.PI) * (0.25 + lean * 0.5);
        bits.setColorAt(index, shade.setRGB(0.35 * glow, 0.68 * glow, glow));
      }
      bits.instanceMatrix.needsUpdate = true;
      if (bits.instanceColor) bits.instanceColor.needsUpdate = true;

      renderer.render(scene, camera);

      const under = (x: number) => {
        spot.set(x, lift - 0.3, 0).project(camera);
        return { x: ((spot.x + 1) / 2) * box.width, y: ((1 - spot.y) / 2) * box.height };
      };
      // The light takes over the screen as the camera reaches the opening.
      return { works: under(-apart), broken: under(apart), flood: smooth(4.4, 1.3, eye.z) };
    },
    dispose() {
      kept.forEach((item) => item.dispose());
      bits.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

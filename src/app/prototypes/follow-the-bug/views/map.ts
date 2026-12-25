import { ease, mix, reader, V, type Layout, type View } from "./view";

// Map: the whole route is laid out on one sheet of blueprint paper. You see all of it first, then
// zoom from stop to stop, and each object stands up when you reach it.

const COLUMNS = 4;
const ACROSS = 12;
const DOWN = 12.5;

const lines = new WeakMap<Layout, ReturnType<typeof reader>>();
const middle = V(0, 0, 0);

export const map: View = {
  id: "map",
  text: "sheet",
  fov: 24,
  letterSize: 5.4,
  letterDepth: 0.9,
  flatLetters: true,
  shadow: 14,
  lay(count) {
    const places = Array.from({ length: count }, (_, index) => {
      if (!index) return { position: V(0, 0, 0), turn: 0, size: 1 };
      const row = Math.floor((index - 1) / COLUMNS);
      const step = (index - 1) % COLUMNS;
      const column = row % 2 ? COLUMNS - 1 - step : step;
      return { position: V((column - (COLUMNS - 1) / 2) * ACROSS, 0, 11 + row * DOWN + (column % 2 ? 1.6 : -1.2)), turn: 0, size: 1.55 };
    });
    const path: Layout["path"] = [{ at: V(15, 0, -4.4) }, { at: V(18.5, 0, -1) }, { at: V(9, 0, 1.6), stop: 0 }, { at: V(-6, 0, 1.4) }, { at: V(-21, 0, 3) }, { at: V(-24.5, 0, 9) }];
    places.forEach(({ position: at }, index) => {
      if (!index) return;
      const last = index === count - 1;
      path.push({ at: last ? V(at.x + (at.x > 0 ? -3.2 : 3.2), 0.05, at.z + 0.8) : V(at.x + (Math.floor((index - 1) / COLUMNS) % 2 ? -1 : 1) * 1.4, 0, at.z + 4), stop: index });
      if (!last && index % COLUMNS === 0) {
        const out = at.x > 0 ? 1 : -1;
        path.push({ at: V(at.x + out * 6, 0, at.z + 5.5) }, { at: V(at.x + out * 6.4, 0, at.z + DOWN + 1) });
      }
    });
    return { places, path };
  },
  shot(layout, along, aspect, narrow, finish, out) {
    if (!lines.has(layout)) lines.set(layout, reader(layout.places.map((place, index) => (index ? place.position : V(0, 0, 8)))));
    const deep = Math.max(...layout.places.map((place) => place.position.z));
    const start = Math.max(1 - ease(along, 0.05, 0.95), narrow ? 0 : finish);
    lines.get(layout)!(along, out.look);
    middle.set(0, 0, deep / 2 - 0.5);
    out.look.lerp(middle, start);
    out.look.y = mix(1.9, 0, start);
    // How far away: near a stop, a little higher between stops, and right back for the whole map.
    const between = Math.sin((along - Math.floor(along)) * Math.PI);
    const fit = Math.max(1, (narrow ? 1.15 : 1.6) / aspect);
    const near = (narrow ? 25 : 33) * fit + between * 12;
    // A low, wide window loses more of its height to the menu.
    const low = narrow ? 0 : Math.min(1, Math.max(0, aspect - 1.6) * 2);
    const whole = Math.max(narrow ? 100 : 124, (narrow ? 122 : 109) * fit) * (1 + low * 0.1);
    const away = mix(near, whole, start);
    const pitch = mix(0.66, 1.02, start);
    out.eye.set(out.look.x, out.look.y + Math.sin(pitch) * away, out.look.z + Math.cos(pitch) * away);
    out.shift = narrow ? [0, 0] : [0.155, (0.045 - low * 0.035) * start];
    // Close up, the rows behind fade away; the whole map stays clear.
    out.fog = start > 0.02 ? [mix(away + 5, 400, start), mix(away + 19, 900, start)] : [away + 5, away + 19];
  },
  build(group, parts, built) {
    // Leaning back, so the whole map reads from above, then standing up.
    const up = 1 - (1 - built) ** 2;
    group.rotation.x = -(1 - up) * 0.75;
    group.position.set(0, 0.1 * (1 - up), (1 - up) * 0.9);
  },
  scenery: (kit, layout) =>
    layout.places.slice(1).map(({ position: at }) => {
      const plate = kit.box(9, 0.06, 7.6, kit.land, at.x, 0.03, at.z + 0.5, 0.03);
      plate.castShadow = false;
      return plate;
    }),
};

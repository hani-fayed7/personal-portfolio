import { mix, type Pointer } from "./types";

// The page's background: a dotted grid that bulges around the pointer, as if under a lens, and
// under a second, slow bulge that wanders on its own, so the grid is never quite still. It
// drifts as the page scrolls.

const STEP = 46;
const PIECE = 15;
const REACH = 190; // how far from a bulge's middle it is felt, in pixels
const POWER = 0.46;

type Bulge = { x: number; y: number; power: number };

export function makeGrid(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  const near: Bulge = { x: -1000, y: -1000, power: 0 };
  const wander: Bulge = { x: 0, y: 0, power: 0.24 };
  let width = 0;
  let height = 0;
  let colour = "#b9b9b9";

  const measure = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context?.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  const push = (x: number, y: number, bulge: Bulge): [number, number] => {
    if (!bulge.power) return [x, y];
    const dx = x - bulge.x;
    const dy = y - bulge.y;
    const far = dx * dx + dy * dy;
    if (far > REACH * REACH * 6) return [x, y];
    const by = 1 + bulge.power * Math.exp(-far / (REACH * REACH * 0.5));
    return [bulge.x + dx * by, bulge.y + dy * by];
  };
  const bends = (at: number, across: "x" | "y") => [near, wander].some((bulge) => bulge.power > 0 && Math.abs(at - bulge[across]) < REACH * 2.5);

  return {
    measure,
    setColour(next: string) {
      colour = next;
    },
    /** `scroll` is how far the page is scrolled; the grid moves a third as fast. `still` stops the wandering. */
    draw(pointer: Pointer, scroll: number, time: number, still: boolean) {
      if (!context) return;
      if (pointer.on) {
        near.x = near.power < 0.01 ? pointer.x : mix(near.x, pointer.x, 0.22);
        near.y = near.power < 0.01 ? pointer.y : mix(near.y, pointer.y, 0.22);
      }
      near.power = mix(near.power, pointer.on ? POWER : 0, 0.1);
      if (near.power < 0.003) near.power = 0;
      wander.power = still ? 0 : 0.24;
      wander.x = width * (0.5 + 0.36 * Math.sin(time * 0.11 + 1));
      wander.y = height * (0.5 + 0.3 * Math.cos(time * 0.16));
      const shift = ((-scroll * 0.3) % STEP) - STEP;
      context.clearRect(0, 0, width, height);
      context.strokeStyle = colour;
      context.lineWidth = 1.6;
      context.lineCap = "round";
      context.setLineDash([0.1, 7.6]);
      context.beginPath();
      for (let x = STEP / 2; x < width + STEP; x += STEP) {
        if (!bends(x, "x")) {
          context.moveTo(x, shift);
          context.lineTo(x, height + STEP);
          continue;
        }
        for (let y = shift; y <= height + STEP; y += PIECE) {
          const [px, py] = push(...push(x, y, near), wander);
          if (y === shift) context.moveTo(px, py);
          else context.lineTo(px, py);
        }
      }
      for (let y = shift; y < height + STEP; y += STEP) {
        if (!bends(y, "y")) {
          context.moveTo(0, y);
          context.lineTo(width, y);
          continue;
        }
        for (let x = 0; x <= width + PIECE; x += PIECE) {
          const [px, py] = push(...push(x, y, near), wander);
          if (x === 0) context.moveTo(px, py);
          else context.lineTo(px, py);
        }
      }
      context.stroke();
    },
  };
}

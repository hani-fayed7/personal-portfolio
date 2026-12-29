// Prototype "two views": what the page, its scroll loop and the 3D stage tell each other.

export type View = "user" | "tester";
export type Look = "solid" | "line";
export type Tone = "playful" | "calm";
export type Colours = { paper: string; ink: string; accent: string; grid: string };
export type Pointer = { x: number; y: number; on: boolean };

/** How the mascot stands when it is drawn alone: greeting, holding up the magnifier, walking, or glad. */
export type Pose = "hello" | "inspect" | "walk" | "cheer";
/** The mascot alone, drawn into a small canvas that sits in the page. `walk` is for the walking pose. */
export type Portrait = { target: HTMLCanvasElement; pose: Pose; walk?: { phase: number; stride: number; facing: number } };

export type StageFrame = {
  time: number;
  tone: Tone;
  pointer: Pointer;
  /** The whole scene, drawn to fit `host`, at this point of the tester view's opening (0 to 1). */
  scene: { progress: number; host: HTMLElement } | null;
  portraits: Portrait[];
};

/** The glass of the mascot's magnifier, in pixels from the host's top left corner. */
export type Glass = { x: number; y: number; r: number };

export type Stage = {
  canvas: HTMLCanvasElement;
  setLook: (look: Look, colours: Colours) => void;
  frame: (input: StageFrame) => Glass | null;
  dispose: () => void;
};

/** Where things happen along the tester view's opening, as shares of its scroll. */
export const BEATS = {
  walk: [0.1, 0.42],
  found: [0.44, 0.6],
  raise: [0.6, 0.7],
  open: [0.74, 0.94],
} as const;

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
/** 0 before `from`, 1 after `to`, eased in between. */
export const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

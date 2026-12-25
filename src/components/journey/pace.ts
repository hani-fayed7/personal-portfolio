/** How much the 3D world draws: device pixels per CSS pixel (0 = no 3D at all), and shadows or not. */
export type Level = { pixels: number; shadows: boolean };

const WARM_UP = 1500; // Loading the page is slow on every computer, so the start doesn't count.
const WINDOW = 1000;
const FRAMES = 5;

/**
 * Watches how long frames take after the page opens and steps down on a slow computer, such as one
 * without a graphics card. Call it with every frame's milliseconds; it answers when something has
 * to change. After one smooth second it stops watching: the picture never changes later.
 */
export function makePace(start: number): (gap: number) => Level | null {
  const steps: (Level & { above: number })[] = [
    // `above`: the frame time (ms) that is too slow for staying at the step before this one.
    ...(start > 1 ? [{ pixels: 1, shadows: true, above: 24 }] : []),
    { pixels: 0.75, shadows: true, above: 45 },
    { pixels: 0.5, shadows: false, above: 45 },
    { pixels: 0, shadows: false, above: 250 },
  ];
  let waited = 0;
  let time = 0;
  let gaps: number[] = [];
  return (gap) => {
    if (!steps.length) return null;
    waited += gap;
    if (waited < WARM_UP) return null;
    time += gap;
    gaps.push(gap);
    if (time < WINDOW || gaps.length < FRAMES) return null;
    // The middle value, so single long frames don't count.
    const usual = gaps.sort((a, b) => a - b)[gaps.length >> 1];
    time = 0;
    gaps = [];
    const [{ above, ...level }] = steps;
    if (usual <= above) {
      steps.length = 0;
      return null;
    }
    steps.shift();
    return level;
  };
}

import { describe, expect, it } from "vitest";
import { makePace, type Level } from "@/components/journey/pace";

/** Feeds frames that take `gap(level)` milliseconds for `seconds`, and returns every change. */
function run(start: number, gap: (level: Level) => number, seconds = 20) {
  const pace = makePace(start);
  const changes: { at: number; level: Level }[] = [];
  let level: Level = { pixels: start, shadows: true };
  for (let time = 0; time < seconds * 1000; ) {
    const took = gap(level);
    time += took;
    const next = pace(took);
    if (next) {
      level = next;
      changes.push({ at: time, level });
    }
  }
  return changes;
}

describe("how much the 3D draws on a slow computer", () => {
  it("changes nothing at 60 or 30 frames a second on a normal screen", () => {
    expect(run(1, () => 16.7)).toEqual([]);
    expect(run(1, () => 33)).toEqual([]);
  });

  it("changes nothing on a sharp screen that keeps up", () => {
    expect(run(1.75, () => 16.7)).toEqual([]);
  });

  it("draws a sharp screen with normal pixels when it can't keep up", () => {
    const changes = run(1.75, ({ pixels }) => (pixels > 1 ? 30 : 16.7));
    expect(changes.map((change) => change.level)).toEqual([{ pixels: 1, shadows: true }]);
    expect(changes[0].at).toBeLessThan(3000);
  });

  it("goes down in steps until the page is smooth, and then stops", () => {
    const changes = run(1, ({ pixels }) => (pixels === 1 ? 100 : pixels > 0.5 ? 60 : 30));
    expect(changes.map((change) => change.level)).toEqual([
      { pixels: 0.75, shadows: true },
      { pixels: 0.5, shadows: false },
    ]);
    expect(changes.at(-1)!.at).toBeLessThan(5000);
  });

  it("gives up the 3D only when even the lowest step is unusable", () => {
    expect(run(1, () => 100).at(-1)!.level).toEqual({ pixels: 0.5, shadows: false });
    expect(run(1, () => 400).at(-1)!.level).toEqual({ pixels: 0, shadows: false });
  });

  it("ignores single long frames", () => {
    let count = 0;
    expect(run(1, () => (++count % 10 === 0 ? 180 : 16.7))).toEqual([]);
  });

  it("stops watching once it has been smooth, so a busy moment later changes nothing", () => {
    let time = 0;
    expect(run(1, () => { const took = time > 6000 ? 120 : 16.7; time += took; return took; })).toEqual([]);
  });
});

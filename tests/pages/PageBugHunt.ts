import type { Locator, Page } from "@playwright/test";

/** The page-wide bug hunt: a fixed, decorative canvas, read here through its pixels. */
export class PageBugHunt {
  readonly canvas: Locator;
  readonly counter: Locator;

  constructor(private readonly page: Page) {
    this.canvas = page.locator("canvas[data-page-bugs]");
    this.counter = page.locator("[data-bug-counter]");
  }

  /**
   * Centres (in window coordinates) of bugs drawn in view. Bugs not yet found are faint,
   * found ones solid: `which` picks between them by how opaque their pixels are.
   */
  async visibleBugs(which: "unfound" | "found" = "unfound"): Promise<{ x: number; y: number }[]> {
    return this.canvas.evaluate((canvas: HTMLCanvasElement, kind) => {
      const context = canvas.getContext("2d")!;
      const { width, height } = canvas;
      const data = context.getImageData(0, 0, width, height).data;
      const [min, max] = kind === "unfound" ? [20, 140] : [180, 256];
      const scale = canvas.clientWidth / width;
      const cell = Math.round(28 / scale);
      const cells = new Map<string, { x: number; y: number; n: number }>();
      for (let y = 0; y < height; y += 2) {
        for (let x = 0; x < width; x += 2) {
          const alpha = data[(y * width + x) * 4 + 3];
          if (alpha < min || alpha >= max) continue;
          const key = `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
          const entry = cells.get(key) ?? { x: 0, y: 0, n: 0 };
          entry.x += x;
          entry.y += y;
          entry.n += 1;
          cells.set(key, entry);
        }
      }
      const clusters: { x: number; y: number; n: number }[] = [];
      for (const entry of cells.values()) {
        const point = { x: entry.x / entry.n, y: entry.y / entry.n };
        const near = clusters.find((other) => Math.hypot(other.x - point.x, other.y - point.y) * scale < 30);
        if (near) {
          near.x = (near.x * near.n + point.x * entry.n) / (near.n + entry.n);
          near.y = (near.y * near.n + point.y * entry.n) / (near.n + entry.n);
          near.n += entry.n;
        } else clusters.push({ ...point, n: entry.n });
      }
      // Ignore tiny specks (anti-aliasing), keep bug-sized clusters.
      return clusters.filter((cluster) => cluster.n > 6).map((cluster) => ({ x: cluster.x * scale, y: cluster.y * scale }));
    }, which);
  }

  /** How wide the magnifier ring is along the row through a point (0 when there is none). */
  async lensWidthAt(point: { x: number; y: number }): Promise<number> {
    return this.canvas.evaluate((canvas: HTMLCanvasElement, at) => {
      const context = canvas.getContext("2d")!;
      const scale = canvas.width / canvas.clientWidth;
      const row = context.getImageData(0, Math.round(at.y * scale), canvas.width, 1).data;
      const solid: number[] = [];
      for (let x = 0; x < canvas.width; x += 1) if (row[x * 4 + 3] > 200) solid.push(x);
      return solid.length ? (Math.max(...solid) - Math.min(...solid)) / scale : 0;
    }, point);
  }

  async snapshot(): Promise<string> {
    return this.canvas.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  }
}

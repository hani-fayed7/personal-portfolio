import type { Locator, Page } from "@playwright/test";

/** The home opening's bug game: a decorative canvas, read here through its pixels. */
export class BugGame {
  readonly section: Locator;
  readonly canvas: Locator;
  readonly counter: Locator;

  constructor(private readonly page: Page) {
    this.section = page.getByRole("region", { name: "Hani Fayed" });
    this.canvas = page.locator("canvas[data-bug-game]");
    this.counter = page.locator("[data-bug-counter]");
  }

  /** Centres of drawn bugs, in page coordinates, found by scanning the canvas pixels. */
  async bugPositions(): Promise<{ x: number; y: number }[]> {
    return this.canvas.evaluate((canvas: HTMLCanvasElement) => {
      const context = canvas.getContext("2d")!;
      const { width, height } = canvas;
      const data = context.getImageData(0, 0, width, height).data;
      const cell = Math.round(28 * (width / canvas.clientWidth));
      const cells = new Map<string, { x: number; y: number; n: number }>();
      for (let y = 0; y < height; y += 2) {
        for (let x = 0; x < width; x += 2) {
          if (data[(y * width + x) * 4 + 3] < 20) continue;
          const key = `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
          const entry = cells.get(key) ?? { x: 0, y: 0, n: 0 };
          entry.x += x;
          entry.y += y;
          entry.n += 1;
          cells.set(key, entry);
        }
      }
      const scale = canvas.clientWidth / width;
      const box = canvas.getBoundingClientRect();
      // Merge neighbouring cells that belong to the same bug (bugs start at least 40 px apart).
      const clusters: { x: number; y: number; n: number }[] = [];
      for (const entry of cells.values()) {
        const point = { x: entry.x / entry.n, y: entry.y / entry.n };
        const near = clusters.find((other) => Math.hypot(other.x - point.x, other.y - point.y) * scale < 30);
        if (near) {
          // Average the parts, weighted by how many pixels each holds.
          near.x = (near.x * near.n + point.x * entry.n) / (near.n + entry.n);
          near.y = (near.y * near.n + point.y * entry.n) / (near.n + entry.n);
          near.n += entry.n;
        } else {
          clusters.push({ ...point, n: entry.n });
        }
      }
      return clusters.map((cluster) => ({ x: cluster.x * scale + box.left, y: cluster.y * scale + box.top }));
    });
  }

  /** A fingerprint of the canvas, to tell whether it changes over time. */
  async snapshot(): Promise<string> {
    return this.canvas.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  }
}

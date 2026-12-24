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
   * Jumps to a position on the page and waits until it is there and the bugs are redrawn.
   * A mouse-wheel scroll goes on for a moment, longer on a slow machine, so bug positions
   * read after a fixed wait could already be out of date when clicked.
   */
  async scrollTo(top: number) {
    await this.page.evaluate(async (y) => {
      window.scrollTo({ top: y, behavior: "instant" });
      // The page's scroll event, and the redraw it causes, come before the next frames.
      for (let frame = 0; frame < 3; frame += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
    }, top);
  }

  /**
   * Centres (in window coordinates) of bugs drawn in view. Bugs not yet found are faint,
   * found ones solid: `which` picks between them. Each bug is one connected shape (its
   * strokes are at most a few pixels apart), so a found bug next to an unfound one is never
   * mistaken for part of it.
   */
  async visibleBugs(which: "unfound" | "found" = "unfound"): Promise<{ x: number; y: number }[]> {
    return this.canvas.evaluate((canvas: HTMLCanvasElement, kind) => {
      const context = canvas.getContext("2d")!;
      const { width, height } = canvas;
      const data = context.getImageData(0, 0, width, height).data;
      const scale = canvas.clientWidth / width;
      const step = 2;
      const columns = Math.ceil(width / step);
      const rows = Math.ceil(height / step);
      const alpha = new Uint8Array(columns * rows);
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < columns; x += 1) alpha[y * columns + x] = data[(y * step * width + x * step) * 4 + 3];
      }
      const seen = new Uint8Array(columns * rows);
      const reach = Math.ceil(6 / step); // strokes of one bug are never further apart than this
      const bugs: { x: number; y: number }[] = [];
      for (let start = 0; start < alpha.length; start += 1) {
        if (seen[start] || alpha[start] < 20) continue;
        const queue = [start];
        seen[start] = 1;
        let sumX = 0;
        let sumY = 0;
        let count = 0;
        let strongest = 0;
        while (queue.length) {
          const cell = queue.pop()!;
          const cx = cell % columns;
          const cy = (cell - cx) / columns;
          sumX += cx;
          sumY += cy;
          count += 1;
          strongest = Math.max(strongest, alpha[cell]);
          for (let dy = -reach; dy <= reach; dy += 1) {
            for (let dx = -reach; dx <= reach; dx += 1) {
              const nx = cx + dx;
              const ny = cy + dy;
              if (nx < 0 || ny < 0 || nx >= columns || ny >= rows) continue;
              const next = ny * columns + nx;
              if (!seen[next] && alpha[next] >= 20) {
                seen[next] = 1;
                queue.push(next);
              }
            }
          }
        }
        // Ignore tiny specks (anti-aliasing); a found bug has solid pixels, an unfound one none.
        if (count <= 6) continue;
        const found = strongest >= 180;
        if ((kind === "found") === found) bugs.push({ x: (sumX / count) * step * scale, y: (sumY / count) * step * scale });
      }
      return bugs;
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

  /**
   * For a failure message: every bug still not found, scrolled into view, with what is
   * under it on the page and where the header ends.
   */
  async describeUnfound(): Promise<string> {
    const lines: string[] = [];
    const height = await this.page.evaluate(() => document.documentElement.scrollHeight);
    for (let top = 0; top < height; top += 300) {
      await this.scrollTo(top);
      for (const bug of await this.visibleBugs()) {
        lines.push(
          await this.page.evaluate(({ x, y }) => {
            const path: string[] = [];
            for (let node = document.elementFromPoint(x, y); node && path.length < 4; node = node.parentElement) path.push(node.tagName.toLowerCase());
            const header = document.querySelector("header")?.getBoundingClientRect();
            return `bug at (${Math.round(x)}, ${Math.round(y)}) with the page scrolled to ${Math.round(scrollY)}: under it ${path.join(" < ")}; header ends at ${Math.round(header?.bottom ?? 0)}`;
          }, bug),
        );
      }
    }
    return lines.join("\n");
  }
}

import type { Locator, Page } from "@playwright/test";

/** The site's mouse pointer: a small magnifier, drawn as a ring over a lens. Decorative. */
export class MagnifierPointer {
  readonly ring: Locator;
  readonly lens: Locator;

  constructor(private readonly page: Page) {
    this.ring = page.locator("canvas[data-magnifier-ring]");
    this.lens = page.locator("[data-magnifier-lens]");
  }

  /** The pointer loads after the page itself; its ring is the sign that it is there. */
  async ready() {
    await this.ring.waitFor({ state: "attached" });
  }

  /** How wide the ring is along the row through a point (0 when there is none). */
  async widthAt(point: { x: number; y: number }): Promise<number> {
    return this.ring.evaluate((canvas: HTMLCanvasElement, at) => {
      const context = canvas.getContext("2d")!;
      const scale = canvas.width / canvas.clientWidth;
      const row = context.getImageData(0, Math.round(at.y * scale), canvas.width, 1).data;
      const solid: number[] = [];
      for (let x = 0; x < canvas.width; x += 1) if (row[x * 4 + 3] > 200) solid.push(x);
      return solid.length ? (Math.max(...solid) - Math.min(...solid)) / scale : 0;
    }, point);
  }

  /** Scrolls an element to the middle of the window, clear of the header. */
  async centre(target: Locator) {
    await target.evaluate(async (element) => {
      element.scrollIntoView({ block: "center", behavior: "instant" });
      for (let frame = 0; frame < 3; frame += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
    });
  }

  /** Test only: opens the lens's private layer, so `shownAndReal` can see what it shows. */
  async openLens() {
    await this.page.addInitScript(() => {
      const attach = Element.prototype.attachShadow;
      Element.prototype.attachShadow = function (this: Element) {
        const root = attach.call(this, { mode: "open" });
        (window as unknown as { lensRoot: ShadowRoot }).lensRoot = root;
        return root;
      };
    });
  }

  /** The text of what the lens shows at its centre, and of what is really under the mouse. */
  async shownAndReal(point: { x: number; y: number }) {
    return this.page.evaluate(({ x, y }) => {
      const root = (window as unknown as { lensRoot: ShadowRoot }).lensRoot;
      const real = document.elementFromPoint(x, y);
      // The lens takes no clicks (inert, no pointer events), so hit-testing would look
      // straight through it: allow it for this one look.
      const host = root.host as HTMLElement;
      host.inert = false;
      host.style.pointerEvents = "auto";
      const shown = root.elementFromPoint(x, y);
      host.style.pointerEvents = "none";
      host.inert = true;
      return [shown?.textContent?.trim().slice(0, 40), real?.textContent?.trim().slice(0, 40)];
    }, point);
  }
}

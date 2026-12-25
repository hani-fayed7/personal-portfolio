// The magnifier's view of the page: a round window holding a copy of the page, scaled up
// and moved so the point under the mouse sits in the middle. The copy lives in a closed
// shadow root inside an aria-hidden, inert element that takes no clicks, so screen readers,
// keyboard users and page scripts only ever meet the real page. A canvas copies as blank, so
// the matching piece of a 3D scene is painted behind the copy (see `paint`).

/** Page parts that are never copied: the pointer's own layers and anything not drawn. */
const SKIP = "script, noscript, template, link, style, iframe, [data-magnifier-ring], [data-magnifier-lens], [data-lens-skip], next-route-announcer";
const FORM_FIELDS = "input, textarea, select";
const REBUILD_EVERY = 400; // ms, at most, and only while the lens is showing

export type Lens = {
  element: HTMLElement;
  show: (x: number, y: number, opacity: number) => void;
  paint: (scene: HTMLCanvasElement | null, x: number, y: number) => void;
  hide: () => void;
  destroy: () => void;
};

export function createLens(radius: number, zoom: number, zIndex: number): Lens {
  const host = document.createElement("div");
  host.dataset.magnifierLens = "";
  host.setAttribute("aria-hidden", "true");
  host.inert = true;
  Object.assign(host.style, {
    position: "fixed",
    left: "0",
    top: "0",
    right: "auto",
    bottom: "auto",
    margin: "0",
    padding: "0",
    border: "0",
    width: `${radius * 2}px`,
    height: `${radius * 2}px`,
    borderRadius: "50%",
    overflow: "hidden",
    pointerEvents: "none",
    zIndex: String(zIndex),
    background: "var(--paper)",
    display: "none",
    contain: "strict",
  });
  const root = host.attachShadow({ mode: "closed" });
  const sheet = document.createElement("style");
  // The copy is a still picture: no animations, and nothing sticks (the lens lines it up instead).
  sheet.textContent = `
    :host { color: var(--ink); }
    .lens-page { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
    .lens-scene { position: absolute; inset: 0; width: 100%; height: 100%; }
    [data-lens-scene] { visibility: hidden; }
    /* See-through, so the enlarged piece of a 3D scene shows behind the copied text. The
       paper colour comes from the lens itself. */
    .lens-page, [data-lens-clear] { background: none !important; }
    .lens-page *, .lens-page *::before, .lens-page *::after { animation: none !important; transition: none !important; }
    .lens-page header { position: relative !important; }
    [data-lens-dialog]:not([open]) { display: none; }
  `;
  const page = document.createElement("div");
  page.className = "lens-page";
  const scenePiece = document.createElement("canvas");
  scenePiece.className = "lens-scene";
  const pieceSize = Math.round(radius * 2 * Math.min(window.devicePixelRatio || 1, 2));
  scenePiece.width = scenePiece.height = pieceSize;
  const piece = scenePiece.getContext("2d");
  let painted = false;
  root.append(sheet, scenePiece, page);
  document.body.append(host);

  let styles: ChildNode[] = [];
  const copyStyles = () => {
    for (const node of styles) node.remove();
    styles = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((node) => node.cloneNode(true) as ChildNode);
    root.prepend(...styles);
  };

  // Each real element and its copy, to follow attribute changes and to line the lens up.
  let twins = new WeakMap<Element, Element>();
  let dirty = true;
  let builtAt = 0;
  let width = 0;

  // A copied pop-up that is open would take the Escape key from the real one, so it is copied
  // as a plain box instead.
  const plain = (copy: HTMLElement) => {
    let top = copy;
    for (const dialog of [copy, ...copy.querySelectorAll<HTMLElement>("dialog")]) {
      if (!dialog.matches("dialog")) continue;
      const box = document.createElement("div");
      for (const { name, value } of dialog.attributes) box.setAttribute(name, value);
      box.dataset.lensDialog = "";
      box.append(...dialog.childNodes);
      if (dialog === copy) top = box;
      else dialog.replaceWith(box);
    }
    return top;
  };

  const build = () => {
    const parts: Node[] = [];
    twins = new WeakMap();
    // Boxes scrolled sideways or down (the certification carousel) keep their scroll in the copy.
    const scrolled: [Element, Element][] = [];
    const pair = (real: Element, copy: Element) => {
      twins.set(real, copy);
      if (real.scrollLeft || real.scrollTop) scrolled.push([real, copy]);
      for (let index = 0; index < real.children.length; index += 1) pair(real.children[index], copy.children[index]);
    };
    for (const child of document.body.children) {
      if (child.matches(SKIP)) continue;
      const copy = plain(child.cloneNode(true) as HTMLElement);
      pair(child, copy);
      copy.querySelectorAll(SKIP).forEach((node) => node.remove());
      copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
      copy.removeAttribute("id");
      // Typed text lives in properties, which cloning leaves behind.
      const fields = child.querySelectorAll<HTMLInputElement>(FORM_FIELDS);
      copy.querySelectorAll<HTMLInputElement>(FORM_FIELDS).forEach((field, index) => {
        if (fields[index] && field.type !== "file") field.value = fields[index].value;
      });
      parts.push(copy);
    }
    page.className = `lens-page ${document.body.className}`;
    width = document.documentElement.clientWidth;
    page.style.width = `${width}px`;
    page.replaceChildren(...parts);
    for (const [real, copy] of scrolled) copy.scrollTo(real.scrollLeft, real.scrollTop);
    dirty = false;
    builtAt = performance.now();
  };

  const watcher = new MutationObserver((records) => {
    for (const record of records) {
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      if (!target || target === host || target.closest("[data-magnifier-ring], [data-magnifier-lens]")) continue;
      // An attribute change (a style set while scrolling, a class, a state) is copied straight
      // across; only new or removed content and text need a fresh copy.
      if (record.type === "attributes" && record.attributeName && record.attributeName !== "id") {
        const twin = twins.get(target);
        if (twin) {
          const value = target.getAttribute(record.attributeName);
          if (value === null) twin.removeAttribute(record.attributeName);
          else twin.setAttribute(record.attributeName, value);
          continue;
        }
      }
      dirty = true;
    }
  });
  watcher.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  const onBoxScroll = (event: Event) => {
    if (!(event.target instanceof Element)) return;
    twins.get(event.target)?.scrollTo(event.target.scrollLeft, event.target.scrollTop);
  };
  document.addEventListener("scroll", onBoxScroll, { capture: true, passive: true });
  const head = new MutationObserver(() => {
    copyStyles();
    dirty = true;
  });
  head.observe(document.head, { childList: true });
  copyStyles();

  return {
    element: host,
    show(x, y, opacity) {
      // Shown first: a copy can only take its scroll positions while it is laid out.
      host.style.transform = `translate(${x - radius}px, ${y - radius}px)`;
      host.style.opacity = String(opacity);
      host.style.display = "block";
      if (dirty && performance.now() - builtAt > REBUILD_EVERY) build();
      if (document.documentElement.clientWidth !== width) build();
      // Line up on the element under the mouse: the same spot of its copy goes in the middle.
      // Where the copy is laid out a little differently (sticky parts, scroll effects) this
      // keeps the lens true to what is under the mouse.
      let local = { x: x + window.scrollX, y: y + window.scrollY };
      let under = document.elementFromPoint(x, y);
      while (under && !twins.has(under)) under = under.parentElement;
      const twin = under ? twins.get(under) : undefined;
      if (under && twin) {
        const real = under.getBoundingClientRect();
        const copy = twin.getBoundingClientRect();
        const origin = page.getBoundingClientRect();
        local = {
          x: (copy.left - origin.left) / zoom + (x - real.left) * (copy.width ? copy.width / zoom / real.width || 1 : 1),
          y: (copy.top - origin.top) / zoom + (y - real.top) * (copy.height ? copy.height / zoom / real.height || 1 : 1),
        };
      }
      page.style.transform = `translate(${radius - zoom * local.x}px, ${radius - zoom * local.y}px) scale(${zoom})`;
    },
    /** Call right after the scene is drawn, while its picture can still be read. */
    paint(scene, x, y) {
      if (!piece || host.style.display === "none" || (!scene && !painted)) return;
      piece.clearRect(0, 0, pieceSize, pieceSize);
      painted = Boolean(scene);
      if (!scene) return;
      const box = scene.getBoundingClientRect();
      const ratio = scene.width / (box.width || 1);
      const side = (radius * 2 * ratio) / zoom;
      piece.drawImage(scene, (x - box.left) * ratio - side / 2, (y - box.top) * ratio - side / 2, side, side, 0, 0, pieceSize, pieceSize);
    },
    hide() {
      host.style.display = "none";
    },
    destroy() {
      watcher.disconnect();
      head.disconnect();
      document.removeEventListener("scroll", onBoxScroll, { capture: true });
      host.remove();
    },
  };
}

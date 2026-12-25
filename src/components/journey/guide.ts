import type { Area } from "./content";

// The header sits on every page; the journey only on the home page. While a journey is on
// screen it guides the header's links to its stops and says which part of the menu is in view.

type Guide = (area: Area) => void;
let guide: Guide | null = null;
let area: Area | null = null;
const listeners = new Set<() => void>();

export function subscribeToArea(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const currentArea = () => area;

export function setArea(next: Area | null) {
  if (next === area) return;
  area = next;
  listeners.forEach((listener) => listener());
}
export function setGuide(next: Guide | null) {
  guide = next;
  if (!next) setArea(null);
}

/** An ordinary click, not one that asks for a new tab, window or download. */
export const isPlainClick = (event: React.MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** For a link's click: goes to the stop on this page, or leaves the link to work as usual. */
export function followGuide(event: React.MouseEvent, to: Area) {
  if (!guide || !isPlainClick(event)) return;
  event.preventDefault();
  guide(to);
}

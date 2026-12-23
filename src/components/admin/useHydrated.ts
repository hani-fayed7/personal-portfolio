import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False during server rendering and before React takes over the page, true after. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

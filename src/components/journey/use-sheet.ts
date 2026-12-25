import { useCallback, useEffect, useRef, useState } from "react";

const KEY = "journeySheet";
const inHistory = (): number | null => {
  const value: unknown = (window.history.state as Record<string, unknown> | null)?.[KEY];
  return typeof value === "number" ? value : null;
};

/**
 * Which stop is open in the sheet. Opening adds a step to the browser's history, so Back closes
 * the sheet, as people expect on a phone, and Forward opens it again.
 */
export function useSheet(count: number) {
  const [open, setOpen] = useState<number | null>(null);
  const leaving = useRef(false);

  useEffect(() => {
    const follow = () => {
      leaving.current = false;
      const stop = inHistory();
      setOpen(stop !== null && stop < count ? stop : null);
    };
    window.addEventListener("popstate", follow);
    // Back from another website, or a reload, with the sheet open.
    if (inHistory() !== null) follow();
    return () => window.removeEventListener("popstate", follow);
  }, [count]);

  const show = useCallback((stop: number) => {
    if (inHistory() !== null) return;
    window.history.pushState({ [KEY]: stop }, "");
    setOpen(stop);
  }, []);
  const close = useCallback(() => {
    // Pressed twice, it must not go back two steps.
    if (leaving.current || inHistory() === null) return;
    leaving.current = true;
    window.history.back();
  }, []);

  return { open, show, close };
}

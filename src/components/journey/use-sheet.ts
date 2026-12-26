import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Stop } from "./content";

const KEY = "journeySheet";
const inHistory = () => (window.history.state as Record<string, unknown> | null)?.[KEY];

/**
 * Which stop is open in the sheet. Opening adds a step to the browser's history, so Back closes
 * the sheet, as people expect on a phone, and Forward opens it again. The step holds the id of the
 * job or project: stops can move, or go, before someone comes back to it.
 */
export function useSheet(stops: Stop[]) {
  const ids = useMemo(() => stops.map((stop) => stop.more?.id), [stops]);
  const [open, setOpen] = useState<number | null>(null);
  const leaving = useRef(false);

  useEffect(() => {
    const follow = () => {
      leaving.current = false;
      const id = inHistory();
      const stop = id ? ids.indexOf(id as string) : -1;
      setOpen(stop < 0 ? null : stop);
    };
    window.addEventListener("popstate", follow);
    // Back from another website, or a reload, with the sheet open.
    if (inHistory()) follow();
    return () => window.removeEventListener("popstate", follow);
  }, [ids]);

  const show = useCallback(
    (stop: number) => {
      const id = inHistory();
      if (id && ids.includes(id as string)) return;
      // A step whose job or project is gone is used again, so Back never seems to do nothing.
      window.history[id ? "replaceState" : "pushState"]({ [KEY]: ids[stop] }, "");
      setOpen(stop);
    },
    [ids],
  );
  const close = useCallback(() => {
    // Pressed twice, it must not go back two steps.
    if (leaving.current || !inHistory()) return;
    leaving.current = true;
    window.history.back();
  }, []);

  return { open, show, close };
}

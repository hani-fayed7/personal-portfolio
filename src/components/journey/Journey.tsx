"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Area, Journey as JourneyData } from "./content";
import { DetailSheet } from "./DetailSheet";
import type { Running } from "./engine";
import { setArea, setGuide } from "./guide";
import { Panel, StillPicture } from "./Stops";
import { useSheet } from "./use-sheet";

/** Room for the text beside the objects. The same rule is in journey.css. */
const WIDE = "(min-width: 900px) and (min-height: 560px)";
const REDUCED = "(prefers-reduced-motion: reduce)";

function useMedia(query: string, onServer: boolean) {
  return useSyncExternalStore(
    (listener) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    },
    () => window.matchMedia(query).matches,
    () => onServer,
  );
}

/**
 * The home page: the stops are normal HTML, and the 3D world (engine.ts) is loaded behind them.
 * Visitors who ask their computer for less motion, or whose browser has no 3D, get the same
 * stops as a still page with pictures.
 */
export function Journey({ journey }: { journey: JourneyData }) {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const running = useRef<Running | null>(null);
  const chosen = useRef<{ open: number | null; picked: string | null }>({ open: null, picked: null });
  const narrow = !useMedia(WIDE, true);
  const reduced = useMedia(REDUCED, false);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [caught, setCaught] = useState(false);
  const moving = !reduced && !failed;
  const { stops } = journey;
  const { open, show, close } = useSheet(stops);

  // The still version is laid out differently, so changing to it would leave visitors at another
  // stop. The stop in view is noted before the change, and shown again right after it.
  const place = useRef<Element | null>(null);
  const notePlace = () => {
    place.current = [...root.current!.querySelectorAll("[data-stop]")].findLast((stop) => stop.getBoundingClientRect().top <= window.innerHeight / 2) ?? null;
  };
  useLayoutEffect(notePlace, []);
  useLayoutEffect(() => {
    if (moving) return;
    if (window.scrollY > 0) place.current?.scrollIntoView({ behavior: "instant" });
    place.current = null;
  }, [moving]);
  const fail = useCallback(() => {
    notePlace();
    setFailed(true);
  }, []);

  const pick = useCallback((id: string) => setPicked((now) => (now === id ? null : id)), []);

  useEffect(() => {
    // The first time, `moving` still has the server's answer. Nobody should download 3D code to see pictures.
    if (!moving || window.matchMedia(REDUCED).matches) return;
    const element = root.current!;
    const stop = new AbortController();
    let timer = 0;
    const canvas = document.createElement("canvas");
    canvas.className = "journey-scene";
    canvas.setAttribute("aria-hidden", "true");
    canvas.dataset.lensScene = "";
    host.current?.append(canvas);
    const say = (text: string) => {
      window.clearTimeout(timer);
      setMessage(text);
      timer = window.setTimeout(() => setMessage(""), 1900);
    };
    void Promise.all([import("./engine"), import("./space-grotesk-shapes.json"), document.fonts.ready])
      .then(async ([{ startJourney }, font]) => {
        if (stop.signal.aborted) return;
        const world = await startJourney(element, canvas, journey, font.default, narrow, stop.signal, {
          stop: (index) => setArea(stops[index].area),
          ready(letters) {
            element.dataset.ready = letters ? "letters" : "";
            place.current = null;
            setCaught(false);
          },
          bug(event) {
            if (event === "caught") setCaught(true);
            say(event === "caught" ? "Caught!" : "It got away. Keep scrolling.");
          },
          lost: fail,
        });
        if (stop.signal.aborted) world.destroy();
        else running.current = world;
        // What was opened or pressed while the world was being built.
        world.setOpen(chosen.current.open !== null);
        world.pick(chosen.current.picked);
      })
      // No 3D on this computer: the still version has all the same content.
      .catch(() => !stop.signal.aborted && fail());
    return () => {
      stop.abort();
      window.clearTimeout(timer);
      running.current?.destroy();
      running.current = null;
      delete element.dataset.ready;
      setArea(null);
      canvas.remove();
    };
  }, [journey, stops, moving, narrow, fail]);

  // Links in the header and the text move along the journey.
  const goTo = useCallback(
    (area: Area) => {
      const index = stops.findIndex((stop) => stop.area === area);
      if (index < 0) return;
      const section = document.getElementById(stops[index].id);
      if (running.current) running.current.goTo(index);
      else section?.scrollIntoView({ behavior: "instant" });
      window.history.replaceState(null, "", index ? `#${stops[index].id}` : window.location.pathname);
      // The keyboard goes along with the view.
      section?.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true });
    },
    [stops],
  );
  useEffect(() => {
    setGuide(goTo);
    return () => setGuide(null);
  }, [goTo]);

  useEffect(() => {
    chosen.current.open = open;
    if (open !== null) opened.current = open;
    running.current?.setOpen(open !== null);
  }, [open]);
  useEffect(() => {
    chosen.current.picked = picked;
    running.current?.pick(picked);
  }, [picked]);

  // Focus returns to the link or button in the text, also when the 3D object was pressed.
  const opened = useRef(0);
  const backToStop = () => root.current?.querySelector<HTMLElement>(`[data-stop="${opened.current}"] [data-opens]`)?.focus({ preventScroll: true });

  return (
    <div ref={root} className="journey" data-view={moving ? "fly" : "still"} data-open={open !== null ? "" : undefined} data-lens-clear="" style={{ "--fit": journey.fit } as React.CSSProperties}>
      <div className="journey-stage">
        <div ref={host} className="journey-host" aria-hidden="true" data-lens-clear="" />
        {stops.map((stop, index) => (
          <section key={stop.id} id={stop.id} data-stop={index} data-kind={stop.kind} aria-labelledby={`${stop.id}-title`}>
            {moving ? null : <StillPicture stop={stop} />}
            <div className="journey-panel" data-panel="">
              <Panel stop={stop} journey={journey} picked={picked} caught={caught} moving={moving} onPick={pick} onOpen={() => show(index)} />
            </div>
          </section>
        ))}
        {moving ? (
          <div className="journey-over" data-lens-skip="">
            {/* The objects themselves can be pressed too. The same actions are on real buttons in the text. */}
            {stops.flatMap((stop, index) =>
              stop.kind === "skills"
                ? (stop.skills ?? [])
                    .filter((skill) => skill.group !== "practices")
                    .map((skill) => <button key={skill.id} type="button" tabIndex={-1} aria-hidden="true" className="journey-spot" data-spot={index} data-spot-id={skill.id} data-away="" onClick={() => pick(skill.id)} />)
                : stop.area === "projects"
                  ? [<button key={stop.id} type="button" tabIndex={-1} aria-hidden="true" className="journey-spot" data-spot={index} data-away="" onClick={() => show(index)} />]
                  : [],
            )}
            <button type="button" className="journey-bug" data-bug="" data-away="" aria-label={caught ? "The bug, caught" : "Catch the bug"} onClick={() => running.current?.pressBug()} />
            <p className="journey-note" data-bug-note="" role="status" data-shown={message ? "" : undefined}>
              {message}
            </p>
          </div>
        ) : null}
      </div>
      <DetailSheet detail={open === null ? null : (stops[open].more?.detail ?? null)} onClose={close} onClosed={backToStop} />
    </div>
  );
}

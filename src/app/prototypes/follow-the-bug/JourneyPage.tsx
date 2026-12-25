"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BrandIcon } from "@/components/icons/Icons";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { DetailDialog } from "./DetailDialog";
import type { Journey, Stop } from "./content";
import type { Running } from "./engine";
import type { View } from "./views/view";

const areas = [
  { area: "about", label: "About" },
  { area: "experience", label: "Experience" },
  { area: "skills", label: "Skills" },
  { area: "projects", label: "Projects" },
] as const;

const SMALL = "(max-width: 899px), (max-height: 559px)";

function useMedia(query: string) {
  return useSyncExternalStore(
    (listener) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Where a tool was used, or that it is not linked to a job or project. */
function whereUsed(stop: Stop, picked: string | null) {
  const skill = stop.skills?.find((item) => item.id === picked);
  if (!skill) return stop.text;
  return skill.usedAt.length ? `${skill.name}: ${skill.usedAt.join(", ")}.` : `${skill.name} is a skill I have outside the jobs and projects here.`;
}

export function JourneyPage({ journey, view }: { journey: Journey; view: View }) {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const running = useRef<Running | null>(null);
  const narrow = useMedia(SMALL);
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const [failed, setFailed] = useState(false);
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [caught, setCaught] = useState(false);
  const [menu, setMenu] = useState(false);
  const [pictures, setPictures] = useState<(string | null)[]>([]);
  // Visitors who ask their computer for less motion get the still version; there is no button for it.
  const moving = !reduced && !failed;
  const { stops } = journey;

  const show = useCallback((index: number) => setOpen(index), []);
  const pick = useCallback((id: string) => setPicked((now) => (now === id ? null : id)), []);

  useEffect(() => {
    if (!moving) return;
    let ended = false;
    let timer = 0;
    const canvas = document.createElement("canvas");
    canvas.className = "ftb-scene";
    canvas.setAttribute("aria-hidden", "true");
    host.current?.append(canvas);
    void Promise.all([import("./engine"), import("./space-grotesk-shapes.json"), document.fonts.ready])
      .then(([{ startJourney }, font]) => {
        if (ended || !root.current) return;
        running.current = startJourney(root.current, canvas, view, journey, font.default, narrow, {
          stop: setCurrent,
          ready: () => root.current?.setAttribute("data-ready", ""),
          bug(event) {
            window.clearTimeout(timer);
            if (event === "caught") {
              setCaught(true);
              setMessage("Caught!");
              timer = window.setTimeout(() => setMessage(""), 1900);
              return;
            }
            setMessage("It got away. Keep scrolling.");
            timer = window.setTimeout(() => setMessage(""), 1900);
          },
        });
      })
      // No 3D on this computer: the version without motion has all the same content.
      .catch(() => !ended && setFailed(true));
    return () => {
      ended = true;
      window.clearTimeout(timer);
      running.current?.destroy();
      running.current = null;
      canvas.remove();
    };
  }, [journey, view, moving, narrow]);

  // Without motion: a still picture per stop, and the magnifier on its own.
  useEffect(() => {
    if (moving) return;
    let ended = false;
    let made: (string | null)[] = [];
    const draw = () =>
      void import("./engine")
        .then(({ takePictures }) => takePictures(journey))
        .then((next) => {
          const old = made;
          made = next;
          if (ended) next.forEach((url) => url && URL.revokeObjectURL(url));
          else setPictures(next);
          old.forEach((url) => url && URL.revokeObjectURL(url));
        })
        .catch(() => undefined);
    draw();
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    let frame = 0;
    let stop = () => {};
    void import("./pointer").then(({ createMagnifier }) => {
      const magnifier = ended ? null : createMagnifier();
      if (!magnifier) return;
      const loop = () => {
        magnifier.draw(null);
        frame = requestAnimationFrame(loop);
      };
      loop();
      stop = magnifier.destroy;
    });
    return () => {
      ended = true;
      theme.disconnect();
      cancelAnimationFrame(frame);
      stop();
      made.forEach((url) => url && URL.revokeObjectURL(url));
    };
  }, [journey, moving]);

  useEffect(() => {
    running.current?.setOpen(open !== null);
  }, [open]);
  useEffect(() => {
    running.current?.pick(picked);
  }, [picked]);

  const goTo = (event: React.MouseEvent, index: number) => {
    event.preventDefault();
    setMenu(false);
    if (running.current) running.current.goTo(index);
    else document.getElementById(stops[index].id)?.scrollIntoView({ behavior: moving ? "smooth" : "instant" });
    // The keyboard goes along with the view.
    document.getElementById(stops[index].id)?.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true });
  };

  const area = stops[current]?.area;
  const contact = stops.length - 1;
  const opened = open === null ? null : (stops[open].more?.detail ?? null);

  return (
    <div ref={root} className="ftb" data-view={moving ? view.id : "still"} data-text={moving ? (narrow ? "flow" : view.text) : "still"} data-narrow={narrow ? "" : undefined} data-open={open !== null ? "" : undefined}>
      <header className="ftb-header">
        <a href="#journey" className="ftb-skip">
          Skip to content
        </a>
        <a href={`#${stops[0].id}`} className="ftb-logo" onClick={(event) => goTo(event, 0)}>
          {journey.logoImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- the uploaded logo, of unknown shape
            <img src={journey.logoImage} alt="" />
          ) : (
            <span aria-hidden="true">{journey.logo}</span>
          )}
          <span className="sr-only">{journey.name}, back to the start</span>
        </a>
        <nav id="ftb-menu" aria-label="Main" data-open={menu ? "" : undefined}>
          {areas.map((item) => {
            const index = stops.findIndex((stop) => stop.area === item.area);
            return index < 0 ? null : (
              <a key={item.area} href={`#${stops[index].id}`} aria-current={area === item.area ? "true" : undefined} onClick={(event) => goTo(event, index)}>
                {item.label}
              </a>
            );
          })}
        </nav>
        <ThemeToggle />
        <a href="#contact" className="ftb-button" onClick={(event) => goTo(event, contact)}>
          Contact me
        </a>
        <button type="button" className="ftb-menu-button" aria-expanded={menu} aria-controls="ftb-menu" onClick={() => setMenu((now) => !now)}>
          Menu
        </button>
      </header>

      <main id="journey" tabIndex={-1} style={{ "--stops": stops.length } as React.CSSProperties}>
        <div className="ftb-stage">
          <div ref={host} className="ftb-scene-host" aria-hidden="true" />
          {stops.map((stop, index) => (
            <section key={stop.id} id={stop.id} data-stop={index} data-kind={stop.kind} aria-labelledby={`${stop.id}-title`}>
              {!moving ? <StillPicture stop={stop} src={pictures[index]} /> : null}
              <div className="ftb-panel" data-panel="">
                <Panel
                  stop={stop}
                  journey={journey}
                  picked={picked}
                  caught={caught}
                  moving={moving}
                  onPick={pick}
                  onOpen={() => show(index)}
                  onContact={(event) => goTo(event, contact)}
                />
              </div>
            </section>
          ))}
          {moving ? (
            <div className="ftb-over" data-lens-skip="">
              {view.id === "map" && !narrow
                ? stops.map((stop, index) =>
                    index ? (
                      <button key={stop.id} type="button" className="ftb-label" data-label={index} data-away="" onClick={(event) => goTo(event, index)}>
                        <span className="sr-only">Go to </span>
                        {stop.label}
                      </button>
                    ) : null,
                  )
                : null}
              {/* The objects themselves can be pressed too. The same actions are on real buttons in the text. */}
              {stops.flatMap((stop, index) =>
                stop.kind === "skills"
                  ? (stop.skills ?? [])
                      .filter((skill) => skill.group !== "practices")
                      .map((skill) => <button key={skill.id} type="button" tabIndex={-1} aria-hidden="true" className="ftb-spot" data-spot={index} data-spot-id={skill.id} data-away="" onClick={() => pick(skill.id)} />)
                  : stop.area === "projects"
                    ? [<button key={stop.id} type="button" tabIndex={-1} aria-hidden="true" className="ftb-spot" data-spot={index} data-away="" onClick={() => show(index)} />]
                    : [],
              )}
              <button type="button" className="ftb-bug" data-bug="" data-away="" data-caught={caught ? "" : undefined} aria-label={caught ? "The bug, caught" : "Catch the bug"} onClick={() => running.current?.pressBug()} />
              <p className="ftb-note" data-bug-note="" role="status" data-shown={message ? "" : undefined}>
                {message}
              </p>
            </div>
          ) : null}
        </div>
      </main>
      <DetailDialog detail={opened} onClose={() => setOpen(null)} />
    </div>
  );
}

function StillPicture({ stop, src }: { stop: Stop; src?: string | null }) {
  const picture = stop.image ?? src;
  if (!picture) return null;
  // eslint-disable-next-line @next/next/no-img-element -- drawn in the browser, or already sized for this frame
  return <img className="ftb-still" src={picture} alt="" />;
}

type PanelProps = {
  stop: Stop;
  journey: Journey;
  picked: string | null;
  caught: boolean;
  moving: boolean;
  onPick: (id: string) => void;
  onOpen: () => void;
  onContact: (event: React.MouseEvent) => void;
};

function Panel({ stop, journey, picked, caught, moving, onPick, onOpen, onContact }: PanelProps) {
  const id = `${stop.id}-title`;
  if (stop.kind === "opening")
    return (
      <>
        <h1 id={id} tabIndex={-1} className={moving ? "sr-only" : undefined}>
          {stop.title}
        </h1>
        <p className="ftb-role">{stop.meta}</p>
        <div className="ftb-body">
          <p>{stop.text}</p>
          <p className="ftb-actions">
            <a href="#contact" className="ftb-button" onClick={onContact}>
              Contact me
            </a>
            {journey.hasCv ? (
              <a href="/cv" className="ftb-button" data-quiet="">
                Download my CV
              </a>
            ) : null}
          </p>
          {moving ? <p className="ftb-hint">Scroll to follow the bug.</p> : null}
        </div>
      </>
    );
  if (stop.kind === "contact")
    return (
      <>
        <h2 id={id} tabIndex={-1}>
          {caught ? "You caught it" : stop.title}
        </h2>
        <div className="ftb-body">
          <p>{caught ? "I do this for a living. Tell me what you're building." : stop.text}</p>
          <p className="ftb-actions">
            <a href="/contact" className="ftb-button">
              Send a message
            </a>
            <a href={`mailto:${journey.email}`} className="ftb-button" data-quiet="">
              {journey.email}
            </a>
          </p>
          <p className="ftb-links">
            <a href={journey.linkedin}>LinkedIn</a>
            <a href={journey.github}>GitHub</a>
            {journey.hasCv ? <a href="/cv">Download my CV</a> : null}
          </p>
        </div>
      </>
    );
  return (
    <>
      <div className="ftb-head">
        <h2 id={id} tabIndex={-1}>
          {stop.title}
        </h2>
        {stop.meta ? <p className="ftb-meta">{stop.meta}</p> : null}
        {stop.skills ? (
          <p className="ftb-used" role="status">
            {whereUsed(stop, picked)}
          </p>
        ) : null}
      </div>
      <div className="ftb-body">
        {stop.text && !stop.skills ? <p>{stop.text}</p> : null}
        {stop.facts?.length ? (
          <dl>
            {stop.facts.map((fact) => (
              <div key={fact.term}>
                <dt>{fact.term}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {stop.points ? (
          <ul className="ftb-points">
            {stop.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        ) : null}
        {stop.certificates ? (
          <ul className="ftb-points">
            {stop.certificates.map((item) => (
              <li key={item.name}>
                {item.name}
                {item.issuer ? `, ${item.issuer}` : ""}
              </li>
            ))}
          </ul>
        ) : null}
        {stop.skills ? (
          <ul className="ftb-skills">
            {stop.skills.map((skill) => (
              <li key={skill.id}>
                <button type="button" aria-pressed={picked === skill.id} onClick={() => onPick(skill.id)}>
                  {skill.group !== "practices" ? <BrandIcon name={skill.logo} className="size-4 shrink-0" /> : null}
                  {skill.name}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {stop.more ? (
          <p className="ftb-actions">
            <button type="button" className="ftb-button" data-quiet={stop.area === "projects" ? undefined : ""} onClick={onOpen}>
              {stop.more.label}
            </button>
          </p>
        ) : null}
      </div>
    </>
  );
}

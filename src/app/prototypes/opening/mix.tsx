"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createMix, drift, place, type EngineOptions, type Mix, type Snapshot } from "./engine";

export type SiteText = { name: string; role: string; intro: string; about: string; portraitId: string | null; portraitAlt: string };

type Result = { ok: boolean; got: string };
type Phase = "idle" | "running" | "tested" | "fixing" | "fixed" | "still";
export const LABELS: Record<string, string> = {
  bugs: "No bugs on the page",
  letter: "The name can be read",
  intro: "The intro makes sense",
  button: "Buttons are in place",
  label: "Button text is centred",
  logo: "Logo is level with the menu",
};
const ORDER = ["bugs", "letter", "intro", "button", "label", "logo"];

/** Looks at the real page: how many of these pieces are out of place? */
function countLoose(stage: HTMLElement, prefix: string, one: string, many: string): Result | null {
  const all = [...stage.querySelectorAll<HTMLElement>(`[data-piece^="${prefix}"]`)].filter((element) => element.offsetParent);
  const out = all.filter((element) => drift(element).distance > 1.2 || drift(element).turned > 1).length;
  return all.length ? { ok: out === 0, got: `${out} ${out === 1 ? one : many} loose` } : null;
}
function measure(stage: HTMLElement, bugs: number): Record<string, Result> {
  const results: Record<string, Result | null> = {
    bugs: { ok: bugs === 0, got: `${bugs} left` },
    letter: countLoose(stage, "letter", "letter", "letters"),
    intro: countLoose(stage, "intro", "part", "parts"),
    button: countLoose(stage, "button", "button", "buttons"),
    label: null,
    logo: null,
  };
  const label = stage.querySelector<HTMLElement>('[data-fault="label"]');
  const button = label?.closest<HTMLElement>("[data-piece]");
  if (label && button) {
    const left = place(button, label).x + drift(label).x;
    const right = button.offsetWidth - left - label.offsetWidth;
    results.label = { ok: Math.abs(left - right) < 2.2, got: `${Math.round(left)} and ${Math.round(right)} px` };
  }
  const logo = stage.querySelector<HTMLElement>('[data-fault="logo"]');
  const menu = [...stage.querySelectorAll<HTMLElement>("nav a")].find((link) => link.offsetParent);
  if (logo?.offsetParent && menu) {
    const a = place(stage, logo);
    const b = place(stage, menu);
    const off = a.y + a.height / 2 + drift(logo).y - (b.y + b.height / 2);
    results.logo = { ok: Math.abs(off) < 1.6, got: `${Math.round(off)} px low` };
  }
  return Object.fromEntries(Object.entries(results).filter((entry): entry is [string, Result] => entry[1] !== null));
}

export function useMix(stage: RefObject<HTMLElement | null>, options: Omit<EngineOptions, "onChange">) {
  const mix = useRef<Mix | null>(null);
  const setup = useRef(options);
  const [snapshot, setSnapshot] = useState<Snapshot>({ stage: "whole", bugs: options.bugs.length, caught: [] });
  const [results, setResults] = useState<Record<string, Result>>({});
  const [shown, setShown] = useState(0);
  const [hint, setHint] = useState<{ x: number; y: number } | null>(null);
  /** Nothing moves: reduced motion, or no WebGL. The checks still run. */
  const [still, setStill] = useState(false);
  const bugs = useRef(options.bugs.length);

  useEffect(() => {
    let cancelled = false;
    const element = stage.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      bugs.current = 0;
      const timer = window.setTimeout(() => {
        setStill(true);
        setSnapshot({ stage: "fixed", bugs: 0, caught: [] });
        setShown(ORDER.length);
      });
      return () => window.clearTimeout(timer);
    }
    void createMix(element, {
      ...setup.current,
      onChange: (next) => {
        bugs.current = next.bugs;
        setSnapshot(next);
      },
    }).then((created) => {
      if (cancelled) created?.destroy();
      else if (created) {
        mix.current = created;
        created.start();
      } else {
        // No WebGL here: the page is simply shown as it should be.
        bugs.current = 0;
        setStill(true);
        setSnapshot({ stage: "fixed", bugs: 0, caught: [] });
        setShown(ORDER.length);
      }
    });
    return () => {
      cancelled = true;
      mix.current?.destroy();
      mix.current = null;
    };
  }, [stage]);

  // The checks run all the time; the list shows them once the tests have been run.
  useEffect(() => {
    const run = () => {
      if (!stage.current) return;
      const next = measure(stage.current, bugs.current);
      setResults((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next));
      const spot = mix.current?.hint() ?? null;
      setHint((previous) => (spot === null ? null : previous && Math.hypot(previous.x - spot.x, previous.y - spot.y) < 4 ? previous : spot));
    };
    const first = window.setTimeout(run);
    const timer = window.setInterval(run, 90);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [stage]);

  const ids = ORDER.filter((id) => results[id]);
  const allOk = ids.length > 0 && ids.every((id) => results[id].ok);
  const done = snapshot.stage === "fixed";
  const fixing = snapshot.stage === "catching" || snapshot.stage === "rebuilding";
  const phase: Phase = still ? (shown < ids.length ? "running" : "still") : done ? "fixed" : fixing ? "fixing" : shown === 0 ? "idle" : shown < ids.length ? "running" : "tested";

  useEffect(() => {
    if (shown === 0 || shown >= ORDER.length) return;
    const timer = window.setTimeout(() => setShown((value) => value + 1), 110);
    return () => window.clearTimeout(timer);
  }, [shown]);
  useEffect(() => {
    if (!allOk || snapshot.stage !== "broken") return;
    const timer = window.setTimeout(() => {
      setShown(ORDER.length);
      mix.current?.settle();
    }, 500);
    return () => window.clearTimeout(timer);
  }, [allOk, snapshot.stage]);

  const skip = useCallback((quick = true) => {
    setShown(ORDER.length);
    mix.current?.finish(quick);
  }, []);
  // Someone who only scrolls leaves a repaired page behind.
  useEffect(() => {
    if (done) return;
    const onScroll = () => {
      if (window.scrollY > window.innerHeight * 0.4) skip(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [done, skip]);

  const press = (button: DOMRect) => {
    if (phase === "idle" || phase === "still") setShown(1);
    else if (phase === "tested") void mix.current?.fixAll(button);
    else if (phase === "fixing") skip(true);
    else if (phase === "fixed" && mix.current) {
      setShown(0);
      mix.current.start();
    }
  };
  const passing = ids.slice(0, shown).filter((id) => results[id].ok).length;
  return { phase, still, ids, results, shown: done && !still ? ids.length : shown, passing, hint: phase === "fixing" ? null : hint, caught: snapshot.caught, press, skip, fixOne: (id: string) => mix.current?.fixOne(id) };
}
export type MixState = ReturnType<typeof useMix>;

const words: Record<Phase, string> = { idle: "Run tests", running: "Running", tested: "Fix everything", fixing: "Finish now", fixed: "Break it again", still: "Run tests again" };

export function RunButton({ mix }: { mix: MixState }) {
  return (
    <button type="button" className="mix-run" data-phase={mix.phase} disabled={mix.phase === "running"} onClick={(event) => mix.press(event.currentTarget.getBoundingClientRect())}>
      {words[mix.phase]}
    </button>
  );
}

export function Score({ mix }: { mix: MixState }) {
  return (
    <p aria-live="polite" className="mix-score" data-done={mix.phase === "fixed" || mix.phase === "still" ? "yes" : undefined}>
      {mix.shown ? `${mix.passing} of ${mix.ids.length} pass` : `${mix.ids.length || ORDER.length} checks`}
    </p>
  );
}

export function Checks({ mix }: { mix: MixState }) {
  const ids = mix.ids.length ? mix.ids : ORDER;
  return (
    <ul className="mix-checks">
      {ids.map((id, index) => {
        const result = index < mix.shown ? mix.results[id] : undefined;
        const state = !result ? "waiting" : result.ok ? "pass" : "fail";
        return (
          <li key={id} data-check={id} data-state={state}>
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              {state === "waiting" ? <circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none" /> : null}
              {state === "fail" ? <path key="fail" d="M4 4l8 8M12 4l-8 8" /> : null}
              {state === "pass" ? <path key="pass" d="M3 8.5l3.4 3.4L13 4.8" /> : null}
            </svg>
            <span className="mix-check-name">
              {LABELS[id]}
              <span className="sr-only">{state === "waiting" ? ", not run yet" : state === "pass" ? ", passes" : ", fails"}</span>
            </span>
            {state === "fail" ? (
              <button type="button" className="mix-fix" disabled={mix.phase !== "tested"} onClick={() => mix.fixOne(id)}>
                <span className="mix-got">{result?.got}</span>
                <span className="mix-fix-word">Fix</span>
                <span className="sr-only">: {LABELS[id]}</span>
              </button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function Skip({ mix }: { mix: MixState }) {
  return mix.phase === "fixed" || mix.phase === "still" || (mix.phase === "running" && mix.still) ? null : (
    <button type="button" className="mix-skip" onClick={() => mix.skip(true)}>
      Skip<span className="mix-skip-more"> to the fixed site</span>
    </button>
  );
}

/** The name, letter by letter. Screen readers get it whole. */
export function Name({ name, className = "" }: { name: string; className?: string }) {
  let index = -1;
  return (
    <h1 aria-label={name} className={`mix-name ${className}`}>
      {name.split(" ").map((word) => (
        <span key={word} aria-hidden="true" className="mix-word">
          {[...word].map((letter) => {
            index += 1;
            return (
              <span key={index} data-piece={`letter-${index}`} className="mix-letter">
                {letter}
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

/** The intro in four parts, few enough to put back by hand. */
export function Intro({ text, className = "" }: { text: string; className?: string }) {
  const all = text.split(" ");
  const size = Math.ceil(all.length / 4);
  return (
    <p className={`mix-intro ${className}`}>
      {[0, 1, 2, 3].map((part) => {
        const chunk = all.slice(part * size, (part + 1) * size).join(" ");
        return chunk ? (
          <span key={part}>
            <span data-piece={`intro-${part}`} className="mix-chunk">
              {chunk}
            </span>{" "}
          </span>
        ) : null;
      })}
    </p>
  );
}

export function Buttons({ className = "" }: { className?: string }) {
  return (
    <div className={`mix-buttons ${className}`}>
      <Link href="/#projects" prefetch={false} draggable={false} data-piece="button-0" className="mix-button mix-button-main">
        <span data-fault="label" className="inline-block">
          View my projects
        </span>
      </Link>
      <a href="/cv" draggable={false} data-piece="button-1" className="mix-button mix-button-other">
        Download CV
      </a>
    </div>
  );
}

const links = [
  { label: "Projects", href: "/#projects" },
  { label: "Experience", href: "/#experience" },
  { label: "Skills", href: "/#skills" },
  { label: "Contact", href: "/contact" },
];
export function Header({ className = "" }: { className?: string }) {
  return (
    <div className={`mix-header ${className}`}>
      <Link href="/" prefetch={false} draggable={false} aria-label="Hani Fayed, home" className="mix-logo">
        <span data-fault="logo" className="inline-block">
          HF
        </span>
      </Link>
      <nav aria-label="Main">
        <ul>
          {links.map((link) => (
            <li key={link.label}>
              <Link href={link.href} prefetch={false}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

/** What sits on the stage in every look: the first hint and the test runner's cursor. */
export function StageExtras({ mix }: { mix: MixState }) {
  return (
    <>
      <div className="mix-hint" aria-hidden="true" data-on={mix.hint ? "yes" : undefined} style={mix.hint ? { transform: `translate(${mix.hint.x}px, ${mix.hint.y}px)` } : undefined}>
        <span>Pick me up</span>
      </div>
      <div className="mix-cursor" aria-hidden="true">
        <span className="mix-cursor-ring" />
        <svg viewBox="0 0 24 28" width="26" height="30">
          <path d="M2 1.5v21l5.6-5.2 3.6 8.2 4.2-1.9-3.6-8h7.7z" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
        <span className="mix-cursor-name">Test runner</span>
      </div>
    </>
  );
}

/**
 * The same story further down the page: the photo hangs crooked and too far to the side, and
 * straightens as it scrolls into view, with the numbers read from the page as it moves.
 */
export function Straighten({ children, className = "" }: { children: ReactNode; className?: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const moving = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = moving.current;
    const box = frame.current;
    if (!element || !box || !label.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      label.current.dataset.off = "yes";
      return;
    }
    let best = 0;
    const update = () => {
      const { top } = box.getBoundingClientRect();
      // Once it is straight it stays straight.
      best = Math.max(best, Math.min(1, Math.max(0, (window.innerHeight * 0.92 - top) / (window.innerHeight * 0.62))));
      const left = (1 - best) ** 3;
      element.style.transform = left < 0.002 ? "" : `translate(${left * 54}px, ${left * 16}px) rotate(${left * 9}deg)`;
      const { x, turned } = drift(element);
      const ok = Math.abs(x) < 1 && turned < 0.2;
      label.current!.textContent = ok ? "Level" : `${turned.toFixed(1)}° and ${Math.round(x)} px off`;
      label.current!.dataset.ok = String(ok);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <div ref={frame} className={`mix-straighten ${className}`}>
      <div className="mix-straighten-slot" aria-hidden="true" />
      <div ref={moving}>{children}</div>
      <span ref={label} aria-hidden="true" className="mix-straighten-label" />
    </div>
  );
}

export function Portrait({ site, className = "" }: { site: SiteText; className?: string }) {
  return site.portraitId ? (
    // eslint-disable-next-line @next/next/no-img-element -- prototype
    <img src={`/media/${site.portraitId}`} alt={site.portraitAlt} className={className} />
  ) : (
    <div className={className} />
  );
}

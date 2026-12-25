"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode, type Ref, type RefObject } from "react";
import { ThemeToggle } from "@/components/site/ThemeToggle";

export type SiteText = { name: string; role: string; intro: string };
export type Phase = "idle" | "running" | "tested" | "fixing" | "fixed";
export type Result = { ok: boolean; got: string };
/** A check looks at the real elements on the page each time it runs. */
export type Check = { id: string; label: string; measure: (root: HTMLElement) => Result | null };

export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;

export const part = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`);
export const parts = (root: ParentNode, prefix: string) => [...root.querySelectorAll<HTMLElement>(`[data-part^="${prefix}"]`)];
export const visible = (element: HTMLElement | null): element is HTMLElement => !!element && element.offsetParent !== null;
export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How far an element is drawn from where the layout puts it, and how much it is turned. */
export function shift(element: HTMLElement) {
  const value = getComputedStyle(element).transform;
  if (!value || value === "none") return { x: 0, y: 0, deg: 0, distance: 0, mirrored: false };
  const matrix = new DOMMatrix(value);
  const mirrored = matrix.a * matrix.d - matrix.b * matrix.c < 0;
  // The corner's movement includes the turn, so compare centres instead.
  const [ox, oy] = getComputedStyle(element).transformOrigin.split(" ").map(Number.parseFloat);
  const cx = element.offsetWidth / 2 - ox;
  const cy = element.offsetHeight / 2 - oy;
  const x = matrix.e + matrix.a * cx + matrix.c * cy - cx;
  const y = matrix.f + matrix.b * cx + matrix.d * cy - cy;
  return { x, y, deg: mirrored ? 0 : (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI, distance: Math.hypot(x, y), mirrored };
}

/** An element's place in the layout, relative to `root`, ignoring transforms. */
export function place(root: HTMLElement, element: HTMLElement) {
  let x = 0;
  let y = 0;
  for (let node: HTMLElement | null = element; node && node !== root; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y, width: element.offsetWidth, height: element.offsetHeight };
}

/** Runs the checks many times a second and re-renders only when a result changes. */
export function useResults(root: RefObject<HTMLElement | null>, checks: Check[], active: boolean) {
  const [results, setResults] = useState<Record<string, Result>>({});
  useEffect(() => {
    if (!active) return;
    const measure = () => {
      if (!root.current) return;
      const next: Record<string, Result> = {};
      for (const check of checks) {
        const result = check.measure(root.current);
        if (result) next[check.id] = result;
      }
      setResults((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next));
    };
    measure();
    const timer = window.setInterval(measure, 70);
    return () => window.clearInterval(timer);
  }, [root, checks, active]);
  return results;
}

const links = [
  { label: "Projects", href: "/#projects" },
  { label: "Experience", href: "/#experience" },
  { label: "Skills", href: "/#skills" },
  { label: "Contact", href: "/contact" },
];

/**
 * The real opening: header, name, intro and buttons. The HTML is always correct; a version
 * only moves the parts (`data-part`). With `ghost` it draws the outlines of where each part
 * belongs, for decoration only.
 */
export function Page({ site, ghost = false, innerRef, className = "" }: { site: SiteText; ghost?: boolean; innerRef?: Ref<HTMLDivElement>; className?: string }) {
  const [first, ...rest] = site.name.split(" ");
  const lines = [first, rest.join(" ")];
  const letters = lines.map((line, row) => [...line].map((letter, index) => ({ letter, id: `letter-${row ? lines[0].length + index : index}` })));
  const Title = ghost ? "div" : "h1";
  return (
    <div ref={innerRef} className={`${ghost ? "proto-ghost" : "proto-page"} ${className}`} aria-hidden={ghost || undefined} inert={ghost || undefined}>
      <div className="proto-bar mx-auto flex h-[4.75rem] max-w-6xl items-center justify-between gap-6 px-5 md:px-10">
        <Link prefetch={false} data-part="logo" href="/" draggable={false} aria-label="Hani Fayed, home" className="inline-block font-mono text-lg font-bold">
          HF
        </Link>
        <div className="flex items-center gap-8">
          <nav aria-label={ghost ? undefined : "Main"} className="hidden md:block">
            <ul className="flex gap-7">
              {links.map((link, index) => (
                <li key={link.label}>
                  <Link prefetch={false} data-part={`menu-${index}`} href={link.href} draggable={false} className="inline-block py-2 text-base hover:text-accent">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <span data-part="theme" className="inline-block">
            {ghost ? <span className="block size-11 rounded-lg" /> : <ThemeToggle />}
          </span>
        </div>
      </div>
      <div className="proto-body mx-auto max-w-6xl px-5 pt-[clamp(1.5rem,6svh,4.5rem)] md:px-10">
        <p data-part="role" className="w-fit text-lg text-ink-2 md:text-xl">
          {site.role}
        </p>
        <Title
          aria-label={ghost ? undefined : site.name}
          className="mt-[clamp(0.75rem,2.6svh,1.5rem)] w-fit text-[clamp(4rem,min(17vw,21svh),11.5rem)] font-bold leading-[0.86] tracking-[-0.05em]"
        >
          {letters.map((line, row) => (
            <span key={row} data-part={`line-${row}`} aria-hidden="true" className="block w-fit whitespace-nowrap">
              {line.map(({ letter, id }) => (
                <span key={id} data-part={id} className="inline-block">
                  {letter}
                </span>
              ))}
            </span>
          ))}
        </Title>
        <p data-part="intro" className="mt-[clamp(1.25rem,4svh,2.5rem)] max-w-2xl text-xl leading-snug text-ink-2 md:text-2xl">
          {site.intro.split(" ").map((word, index, all) => (
            <span key={index}>
              <span data-part={`word-${index}`} className="inline-block">
                {word}
              </span>
              {index < all.length - 1 ? " " : null}
            </span>
          ))}
        </p>
        <div data-part="buttons" className="mt-[clamp(1.25rem,4svh,2.5rem)] flex w-fit flex-wrap items-start gap-3">
          <Link prefetch={false} data-part="button-0" href="/#projects" draggable={false} className="proto-press inline-flex h-13 items-center rounded bg-ink px-6 text-base font-medium text-paper hover:bg-accent">
            <span data-part="button-0-label">View my projects</span>
          </Link>
          <a data-part="button-1" href="/cv" draggable={false} className="proto-press inline-flex h-13 items-center rounded border-2 border-ink bg-paper px-6 text-base font-medium hover:border-accent hover:text-accent">
            Download CV
          </a>
        </div>
      </div>
    </div>
  );
}

/** The blueprint browser window as a flat drawing, for versions that move it as one piece. */
export function WindowDrawing({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 360 236" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
      <rect x="1" y="1" width="358" height="234" fill="var(--paper)" />
      <line x1="1" y1="32" x2="359" y2="32" />
      {[18, 34, 50].map((cx) => (
        <circle key={cx} cx={cx} cy="17" r="5" />
      ))}
      <rect x="84" y="10" width="190" height="14" opacity="0.5" />
      {[0, 1, 2, 3].map((row) => (
        <g key={row} transform={`translate(28 ${58 + row * 40})`}>
          <rect width="18" height="18" />
          <path d="M4 9l4 4 7-9" />
          <line x1="32" y1="9" x2={160 - row * 20} y2="9" opacity="0.5" />
        </g>
      ))}
      <rect x="244" y="54" width="90" height="150" opacity="0.5" />
      {[38, 66, 96, 52].map((height, bar) => (
        <rect key={bar} x={257 + bar * 18} y={192 - height} width="11" height={height} />
      ))}
    </svg>
  );
}

const buttonText: Record<Phase, string> = {
  idle: "Run tests",
  running: "Running",
  tested: "Fix everything",
  fixing: "Finish now",
  fixed: "Break it again",
};

type RunnerProps = {
  phase: Phase;
  checks: Check[];
  results: Record<string, Result>;
  /** How many checks have reported so far (they come in one after another). */
  shown: number;
  onPress: () => void;
  onSkip: () => void;
  onFixOne: (id: string) => void;
  onPoint?: (id: string | null) => void;
  /** What a visitor can also do, in a few words. */
  hint: ReactNode;
  className?: string;
};

/** The Run tests button, the live checks and the way to skip. */
export function Runner({ phase, checks, results, shown, onPress, onSkip, onFixOne, onPoint, hint, className = "" }: RunnerProps) {
  const reported = checks.slice(0, shown);
  const passing = reported.filter((check) => results[check.id]?.ok).length;
  const started = shown > 0;
  const done = phase === "fixed";
  return (
    <section aria-label="Page checks" className={`proto-runner ${className}`}>
      <div className="flex items-center justify-between gap-4">
        <button type="button" onClick={onPress} disabled={phase === "running"} data-phase={phase} className="proto-run">
          {buttonText[phase]}
        </button>
        <p aria-live="polite" className="font-mono text-sm tabular-nums">
          {started ? (
            <span className={done ? "text-pass" : passing === checks.length ? "text-pass" : "text-ink-2"}>
              {passing} of {checks.length} pass
            </span>
          ) : (
            <span className="text-muted">{checks.length} checks</span>
          )}
        </p>
      </div>
      <ul className="proto-checks">
        {checks.map((check, index) => {
          const result = index < shown ? results[check.id] : undefined;
          const state = !result ? "waiting" : result.ok ? "pass" : "fail";
          return (
            <li key={check.id} data-check={check.id} data-state={state} onPointerEnter={() => onPoint?.(check.id)} onPointerLeave={() => onPoint?.(null)}>
              <svg aria-hidden="true" viewBox="0 0 16 16" className="proto-mark" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {state === "waiting" ? <circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none" /> : null}
                {state === "fail" ? <path key="fail" d="M4 4l8 8M12 4l-8 8" /> : null}
                {state === "pass" ? <path key="pass" d="M3 8.5l3.4 3.4L13 4.8" /> : null}
              </svg>
              <span className="min-w-0 flex-1">
                {check.label}
                <span className="sr-only">{state === "waiting" ? ", not run yet" : state === "pass" ? ", passes" : ", fails"}</span>
              </span>
              {state === "fail" && phase !== "running" ? (
                <button type="button" onClick={() => onFixOne(check.id)} onFocus={() => onPoint?.(check.id)} onBlur={() => onPoint?.(null)} className="proto-fix">
                  <span className="proto-got">{result?.got}</span>
                  <span className="proto-fix-word">Fix</span>
                  <span className="sr-only">: {check.label}</span>
                </button>
              ) : state === "fail" ? (
                <span className="proto-got">{result?.got}</span>
              ) : null}
            </li>
          );
        })}
      </ul>
      <p className="proto-foot">
        {done ? <span>All fixed. The page is as designed.</span> : <span>{hint}</span>}
        {done ? null : (
          <button type="button" onClick={onSkip} className="proto-skip">
            Skip to the fixed site
          </button>
        )}
      </p>
    </section>
  );
}

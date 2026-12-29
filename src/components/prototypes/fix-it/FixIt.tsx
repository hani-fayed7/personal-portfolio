"use client";

import { useActionState, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { brandMarks } from "@/components/icons/brand-marks";
import { contactErrors, type ContactErrors, type ContactField, type ContactState } from "@/content/contact";
import { Melt, Sign, type Skill } from "./marks";
import { startRuntime, type Live } from "./runtime";
import type { Way } from "./scene";
import "./fix-it.css";

// Prototype for phase 5c, kept apart from the real pages. The idea, from the designer:
// the site itself arrives broken, and adding skills fixes it. Two ways in, offered as two
// glowing openings in a dark 3D space: the site that works, and the site that is broken.
// In the broken one every part is put right by skills, and every skill is added the same way:
// at one terminal, for the whole site. Its command is typed there, by the scroll or by the
// visitor's own keys, then its tag leaves the terminal and goes to what it fixes, and the
// terminal answers. A skill is added once; the terminal keeps its sign, and a later job or
// project uses all the kept ones it needs in one go. On the first screen four skills are added,
// and each goes to every part it acts on. The experience is a line of time: one job at a time,
// the earliest first. Once everything is fixed it is all checked again and scanned, and from
// there on the broken site is the working one.
// What is typed, and when, is worked out here as a list of entries (the terminal's whole
// transcript, written into the page); the page's script only follows the scroll through it.

export type { Skill };
export type Send = (state: ContactState, formData: FormData) => Promise<ContactState>;
export type FixItContent = {
  name: string;
  role: string;
  intro: string;
  about: string;
  email: string;
  linkedinUrl: string;
  githubUrl: string;
  hasCv: boolean;
  /** The portrait from the dashboard, if there is one: the large mascot on the first screen shows it under the pointer. */
  portrait: { src: string; alt: string } | null;
  /** In the order of time: the earliest first. */
  jobs: { id: string; role: string; company: string; period: string; kind: string; line: string; skills: Skill[] }[];
  projects: { id: string; slug: string; title: string; summary: string; skills: Skill[] }[];
  /** image: the certificate's picture from the dashboard, if it has one. */
  certifications: { id: string; name: string; issuer: string; image: string | null }[];
  education: { id: string; degree: string; school: string; year: string }[];
  languages: { id: string; name: string; level: string }[];
  /** Every skill, with the companies and projects it is linked to. */
  skills: (Skill & { used: string[] })[];
};

/** The four skills added on the first screen. Each uses the first of its names that the
    published skills hold. All wording is a placeholder for Hani to check. */
const STEPS = [
  { names: ["Exploratory testing"], says: "First, find what is wrong.", result: "4 problems marked", marks: "layout load picture place", fixes: "", checks: "" },
  { names: ["API testing", "Postman", "Integration testing"], says: "The content never arrived. Find where it stopped.", result: "the text and the picture arrive", marks: "", fixes: "load picture", checks: "" },
  { names: ["Functional testing"], says: "Every part must do what it should, where it should.", result: "words and picture in place", marks: "", fixes: "layout place", checks: "" },
  { names: ["Playwright", "Selenium", "Regression testing"], says: "The same checks, run again on every change.", result: "checked again: still fixed", marks: "", fixes: "", checks: "layout load picture place" },
];
/** The part each skill plays in testing, in the order a tester goes through them: the terminal answers with it when
    the skill is added. Which skill belongs to which part is a placeholder for Hani to check. A skill that is not
    named here goes by its group: a practice to the first, a language to "write the code", a tool to "automate". */
const FLOW = [
  { name: "find", skills: ["Exploratory testing", "Functional testing", "UAT support"] },
  { name: "report", skills: ["Jira", "Jam", "Azure DevOps", "ClickUp"] },
  { name: "check behind the screen", skills: ["API testing", "Postman", "Integration testing"] },
  { name: "write the code", skills: ["Python", "Java", "JavaScript", "TypeScript", "Git", "GitHub", "Claude Code"] },
  { name: "automate", skills: ["Playwright", "Selenium", "Appium", "Docker"] },
  { name: "keep it fixed", skills: ["Regression testing"] },
];
const stepOf = (skill: Skill) => {
  const named = FLOW.findIndex((step) => step.skills.some((name) => name.toLowerCase() === skill.name.toLowerCase()));
  return named >= 0 ? named : skill.group === "practices" ? 0 : skill.group === "languages" ? 3 : 4;
};
/** A skill's name as it is typed at the terminal. */
const typed = (name: string) => name.toLowerCase().replace(/\s+/g, "-");
/** What is typed before everything is checked again, and what uses the kept skills again. */
const RUN = "run regression --this-page";
const USE = "use kept";

/** One command of the broken site: what stands above it in the terminal when its turn comes, what is typed, what the
    terminal answers, and where in its stretch of the page (track) its typing starts (a), it is entered (b) and it is
    done (c), each from 0 to 1. It adds one skill, or uses kept ones again. */
type Entry = { key: string; track: "fix" | "jobs" | "works" | "run"; before: string[]; cmd: string; out: string; a: number; b: number; c: number; add?: Skill; use?: Skill[] };
/** A skill in its place in a job or a project: the command that brings it, and its turn among those that command brings. */
type Placed = { skill: Skill; by: string; nth: number; of: number };
/** How much scroll a job or a project takes in the broken site (len, in hundredths of the screen's height), and where
    in it its skills start to arrive (from), are all in (to), and the page moves on to the next one (slide). */
type Stop = { len: number; from: number; to: number; slide: number };
/** The scroll each thing takes, in hundredths of the screen's height: the kept skills used again in one go, one new
    skill, a job or project that has no skill at all, the pause once it is whole, and the move to the next one. */
const TAKES = { use: 26, add: 20, bare: 18, pause: 14, slide: 34 };

/** Works out what is typed in a row of jobs or projects, and when. Every skill is added once, the first time the
    page comes to it (kept grows as it goes); from then on a job or project uses its kept ones again in one command. */
function plan<T extends { skills: Skill[] }>(items: T[], track: "jobs" | "works", lead: number, kept: Skill[], intro: string, title: (item: T) => string) {
  const has = (skill: Skill) => kept.some((item) => item.name === skill.name);
  let at = 0;
  const entries: Entry[] = [];
  const planned = items.map((item, index) => {
    const start = at;
    at += lead;
    const sorted = [...item.skills].sort((a, b) => stepOf(a) - stepOf(b));
    const again = sorted.filter(has);
    const fresh = sorted.filter((skill) => !has(skill));
    const mine: Entry[] = [];
    const placed: Placed[] = [];
    if (again.length) {
      const key = `${track}-${index}-use`;
      mine.push({ key, track, before: [], cmd: USE, out: `${again.length} kept ${again.length === 1 ? "skill" : "skills"} used again`, a: at, b: at + 7, c: at + TAKES.use, use: again });
      again.forEach((skill, nth) => placed.push({ skill, by: key, nth, of: again.length }));
      at += TAKES.use;
    }
    for (const skill of fresh) {
      const key = `${track}-${index}-${typed(skill.name)}`;
      mine.push({ key, track, before: [], cmd: `add ${typed(skill.name)}`, out: `${skill.name.toLowerCase()}: ${FLOW[stepOf(skill)].name}`, a: at, b: at + TAKES.add * 0.45, c: at + TAKES.add, add: skill });
      placed.push({ skill, by: key, nth: 0, of: 1 });
      kept.push(skill);
      at += TAKES.add;
    }
    if (!mine.length) at += TAKES.bare;
    else mine[0].before = [...(entries.length ? [] : [intro]), title(item)];
    entries.push(...mine);
    const to = at;
    const last = index === items.length - 1;
    at += TAKES.pause + (last ? 0 : TAKES.slide);
    const len = at - start;
    return { ...item, placed, stop: { len, from: lead / len, to: (to - start) / len, slide: last ? 1 : (len - TAKES.slide) / len } satisfies Stop };
  });
  const total = Math.max(1, at);
  for (const entry of entries) Object.assign(entry, { a: entry.a / total, b: entry.b / total, c: entry.c / total });
  return { items: planned, entries, total };
}

const WAYS: Way[] = ["works", "broken"];
const vars = (values: Record<string, string | number>) => values as React.CSSProperties;
/** A number between 0 and 1 that is always the same for the same input. */
const chance = (index: number, salt: number) => {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};
const two = (value: number) => String(value).padStart(2, "0");
const four = (value: number) => value.toFixed(4);
const loose = (index: number) =>
  vars({
    "--i": index,
    "--dx": (chance(index, 1) - 0.3).toFixed(2),
    "--dy": ((chance(index, 2) - 0.5) * 0.75).toFixed(2),
    "--r": `${Math.round((chance(index, 3) - 0.5) * 34)}deg`,
    "--b": `${chance(index, 4) > 0.6 ? 5 : 0}px`,
  });
/** How heavy a language is written: the better it is spoken, the bolder. A level this does not know is written plainly. */
const weightOf = (level: string) => (/native|mother|first/i.test(level) ? 800 : /fluent|proficient|advanced/i.test(level) ? 560 : /intermediate|conversational|working/i.test(level) ? 360 : /basic|beginner|elementary/i.test(level) ? 240 : 460);

/** Text whose words (or letters) can come loose. Read aloud, it is always the whole text. */
function Loose({ text, by = "word" }: { text: string; by?: "word" | "letter" }) {
  const words = text.split(/\s+/).filter(Boolean);
  // Where each word's first letter falls among all the letters.
  const starts = words.map((_, index) => words.slice(0, index).join("").length);
  return (
    <>
      <span className="fx-hidden">{text}</span>
      {words.map((word, index) =>
        by === "word" ? (
          <span className="fx-w fx-l" key={index} aria-hidden="true" style={loose(index)}>
            {word}{" "}
          </span>
        ) : (
          <span className="fx-w" key={index} aria-hidden="true">
            {[...word].map((letter, place) => (
              <span className="fx-l" key={place} style={loose(starts[index] + place)}>
                {letter}
              </span>
            ))}{" "}
          </span>
        ),
      )}
    </>
  );
}

/** A word whose letters grow wider under the pointer. Read aloud, it is the word. */
function Wide({ text }: { text: string }) {
  return (
    <>
      <span className="fx-hidden">{text}</span>
      {[...text].map((letter, index) => (
        <span key={index} aria-hidden="true" data-stretch="">
          {letter === " " ? "\u00a0" : letter}
        </span>
      ))}
    </>
  );
}

function Mark({ n, what, low = false }: { n: number; what: string; low?: boolean }) {
  return <span className="fx-mark" aria-hidden="true" data-n={`0${n}`} data-what={what} data-low={low ? "" : undefined} />;
}

/** The skills used in a job or a project: one quiet line of names, each with its sign. In the broken site each is
    unlit until the command that brings it has run. */
function Tools({ skills }: { skills: Placed[] }) {
  if (!skills.length) return null;
  return (
    <ul className="fx-tools" aria-label="Skills used here">
      {skills.map((item) => (
        <li className="fx-tool" key={item.skill.name} data-tool="" data-skill={item.skill.name} data-group={item.skill.group} data-by={item.by} data-nth={item.nth} data-of={item.of}>
          <Sign skill={item.skill} />
          <span>{item.skill.name}</span>
        </li>
      ))}
    </ul>
  );
}

function Bars() {
  return (
    <div className="fx-skeleton" aria-hidden="true">
      <span />
      <span />
      <span />
      <em>Loading</em>
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** Beside the text of the first screen: the mascot, large, standing where a portrait would. Under the pointer it
    shows the real photograph from the dashboard (pressed, the whole of it). Without a photograph it is the mascot alone. */
function Figure({ content }: { content: FixItContent }) {
  const [open, setOpen] = useState(false);
  const photo = content.portrait;
  const first = content.name.split(/\s+/)[0] ?? content.name;
  return (
    <div className="fx-figure" data-fix="picture" data-figure="">
      <button
        type="button"
        className="fx-figure-in"
        data-cursor=""
        data-open={open ? "1" : "0"}
        aria-pressed={photo ? open : undefined}
        aria-label={photo ? `Show the photograph of ${content.name}` : `${content.name}, drawn as the site's mascot`}
        onClick={() => setOpen((value) => !value)}
      >
        {/* The mascot's canvas is put in here, first, by the page's script: both ways in share the one canvas. */}
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- a picture from the dashboard, served by /media
          <img className="fx-figure-photo" src={photo.src} alt={photo.alt} decoding="async" />
        ) : null}
      </button>
      {/* Where the site is broken: the picture that could not be found. */}
      <span className="fx-figure-missing" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
          <path d="M4 4h10l-2 4 3 3-3 3 2 6H4z" />
          <path d="M17.5 4H20v16h-3.5" />
          <circle cx="8.5" cy="9" r="1.5" />
        </svg>
        <span>portrait.jpg</span>
        <em>404 · not found</em>
      </span>
      {photo ? (
        <p className="fx-figure-hint" aria-hidden="true">
          <span className="fx-by-mouse">Point at the mascot. The real {first} is underneath.</span>
          <span className="fx-by-touch">Tap the mascot to see the real {first}.</span>
        </p>
      ) : null}
      <Mark n={3} what="picture not found" />
      <span className="fx-figure-place" data-fix="place">
        <Mark n={4} what="in the wrong place" low />
      </span>
    </div>
  );
}

/** The first screen of the site. It is written whole; where the broken way runs, the page's
    script holds each part back in its broken state until the skill that fixes it is added. */
function Screen({ content }: { content: FixItContent }) {
  const about = content.about.split(/\n+/)[0] ?? "";
  return (
    <div className="fx-screen">
      <p className="fx-label">01 · About</p>
      <p className="fx-statement" data-fix="layout">
        <Loose text={content.intro} />
        <Mark n={1} what="layout" />
      </p>
      <div className="fx-about" data-fix="load">
        <Bars />
        <p className="fx-good">{about}</p>
        <Mark n={2} what="never loads" />
      </div>
      <Figure content={content} />
    </div>
  );
}

/** A link whose name melts into its logo under the pointer, as the skills do. */
function Social({ name, href }: { name: string; href: string }) {
  const sign: Skill = { name, group: "tools", logo: brandMarks[name] ? name : null, image: null };
  return (
    <a className="fx-link fx-social" href={href} data-morph="" aria-label={name}>
      <span className="fx-star-word" aria-hidden="true">
        {name}
      </span>
      <span className="fx-star-sign" aria-hidden="true">
        <Sign skill={sign} />
      </span>
    </a>
  );
}

/** The contact form. It is the site's own: the same checks, the same action and the same limits as the form of the previous design. */
/** 04 · Skills: the tools, loose. Each turns into its logo under the pointer, and says where it was used.
    Which tool is pointed at is kept here and not by the page: a tool that scrolls under a resting pointer then has
    this part drawn again, not the whole page (which took 40 ms, in the middle of the scroll). */
function Cloud({ tools, broken }: { tools: FixItContent["skills"]; broken: boolean }) {
  const [picked, setPicked] = useState(-1);
  // Loose in the air, the tools are in no order: large and small ones mix.
  const cloud = tools.map((skill, index) => ({ skill, index })).sort((a, b) => chance(a.index, 11) - chance(b.index, 11));
  return (
    <section className="fx-belt" aria-labelledby="fx-belt-title">
      <p className="fx-label">04 · Skills</p>
      <h2 className="fx-belt-title" id="fx-belt-title">
        {broken ? "The tools that went into fixing it." : "The tools I work with."}
      </h2>
      <ul className="fx-cloud" onPointerLeave={() => setPicked(-1)}>
        {cloud.map(({ skill, index }) => (
          <li key={skill.name} style={vars({ "--oy": `${Math.round((chance(index, 8) - 0.5) * 30)}px`, "--or": `${((chance(index, 9) - 0.5) * 3).toFixed(1)}deg` })}>
            <button type="button" className="fx-star" data-cursor="" data-group={skill.group} aria-pressed={picked === index} onPointerEnter={() => setPicked(index)} onFocus={() => setPicked(index)} onClick={() => setPicked(index)}>
              <span className="fx-star-word">{skill.name}</span>
              {/* Under the pointer the word turns into the tool's logo. */}
              <span className="fx-star-sign" aria-hidden="true">
                <Sign skill={skill} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {/* Every tool's line is in the page from the start, and only the one pointed at shows. Pointing then changes an
          attribute and no text, so the magnifier does not have to copy the page again each time. */}
      <p className="fx-belt-line" aria-live="polite">
        {tools.map((tool, index) => (
          <span className="fx-belt-used" key={tool.name} hidden={picked !== index}>
            <strong>{tool.name}</strong>
            <span>{tool.used.length ? tool.used.join(" · ") : "A tool I use"}</span>
          </span>
        ))}
        <span className="fx-belt-used" hidden={picked >= 0 && picked < tools.length}>
          <span className="fx-by-mouse">Point at a tool to see where I used it.</span>
          <span className="fx-by-touch">Tap a tool to see where I used it.</span>
        </span>
      </p>
    </section>
  );
}

function Letter({ send, email }: { send: Send; email: string }) {
  const [state, action, pending] = useActionState(send, { status: "idle" });
  const [found, setFound] = useState<ContactErrors | null>(null);
  const form = useRef<HTMLFormElement>(null);
  if (state.status === "sent") {
    return (
      <p className="fx-sent" role="status">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
        Message sent. Thanks, I&apos;ll reply by email.
      </p>
    );
  }
  const errors: ContactErrors = found ?? (state.status === "invalid" ? state.errors : {});
  const values = "values" in state ? state.values : { name: "", email: "", message: "" };
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    const wrong = contactErrors(Object.fromEntries(new FormData(event.currentTarget)));
    if (!Object.keys(wrong).length) return setFound(null);
    event.preventDefault();
    setFound(wrong);
    const first = (["name", "email", "message"] as ContactField[]).find((name) => wrong[name]);
    form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };
  const describe = (name: ContactField) => (errors[name] ? { "aria-invalid": true as const, "aria-describedby": `fx-contact-${name}-error` } : {});
  const wrongWith = (name: ContactField) =>
    errors[name] ? (
      <span className="fx-form-error" id={`fx-contact-${name}-error`}>
        {errors[name]}
      </span>
    ) : null;
  return (
    <form className="fx-form" ref={form} action={action} onSubmit={onSubmit} noValidate>
      {state.status === "limited" ? (
        <p className="fx-form-alert" role="alert">
          You&apos;ve sent several messages already. Try again later, or email {email}.
        </p>
      ) : null}
      {state.status === "failed" ? (
        <p className="fx-form-alert" role="alert">
          The message couldn&apos;t be sent. Try again, or email {email}.
        </p>
      ) : null}
      <p className="fx-form-field">
        <label htmlFor="fx-contact-name">Your name</label>
        <input id="fx-contact-name" name="name" autoComplete="name" defaultValue={values.name} {...describe("name")} />
        {wrongWith("name")}
      </p>
      <p className="fx-form-field">
        <label htmlFor="fx-contact-email">Your email</label>
        <input id="fx-contact-email" name="email" type="email" autoComplete="email" defaultValue={values.email} {...describe("email")} />
        {wrongWith("email")}
      </p>
      <p className="fx-form-field fx-form-wide">
        <label htmlFor="fx-contact-message">Your message</label>
        <textarea id="fx-contact-message" name="message" rows={3} maxLength={5000} defaultValue={values.message} {...describe("message")} />
        {wrongWith("message")}
      </p>
      {/* Hidden from people and screen readers; bots tend to fill it in. */}
      <span className="fx-form-trap" aria-hidden="true">
        <label htmlFor="fx-contact-website">Leave this field empty</label>
        <input id="fx-contact-website" name="website" tabIndex={-1} autoComplete="off" />
      </span>
      <button type="submit" className="fx-send" disabled={pending} data-cursor="send">
        <span>{pending ? "Sending…" : "Send the message"}</span>
        <Arrow />
      </button>
    </form>
  );
}

export function FixIt({ content, fonts, send }: { content: FixItContent; fonts: string; send: Send }) {
  const [way, setWay] = useState<Way>("works");
  /** The tool pointed at among all the tools, or -1. */
  const root = useRef<HTMLDivElement>(null);
  const live = useRef<Live>({ way, version: 0 });
  /** True once the address has been read, so that it is not overwritten before that. */
  const addressRead = useRef(false);

  const known = new Map(content.skills.map((skill) => [skill.name.toLowerCase(), skill]));
  const steps = STEPS.map((step) => {
    const name = step.names.find((item) => known.has(item.toLowerCase())) ?? step.names[0];
    const found: Skill = known.get(name.toLowerCase()) ?? { name, group: "practices", logo: null, image: null };
    // What is typed at the terminal to add it.
    return { ...step, skill: found.name, sign: found, command: `add ${typed(found.name)}` };
  });
  // The terminal's whole transcript, in the order of the page. Every skill is added once, the first time the page
  // comes to it: on the first screen, then job by job, then project by project. From then on it is kept.
  const kept: Skill[] = steps.map((step) => step.sign);
  const firstScreen: Entry[] = steps.map((step, index) => ({
    key: `fix-${index}`,
    track: "fix",
    before: index ? [step.says] : ["This is the site before testing. Each skill I add fixes part of it.", step.says],
    cmd: step.command,
    out: step.result,
    // The same moments the page's script uses for the first screen: typed early in the skill's share of it, done at its end.
    a: 0.06 + (0.86 * (index + 0.03)) / steps.length,
    b: 0.06 + (0.86 * (index + 0.23)) / steps.length,
    c: 0.06 + (0.86 * (index + 0.985)) / steps.length,
    add: step.sign,
  }));
  const jobs = plan(content.jobs, "jobs", 12, kept, "Every job arrives broken. The skills I used in it put it right.", (job) => `${job.company}, ${job.period}`);
  // A project first comes out of the heap, so it has more scroll before its skills.
  const projects = plan(content.projects, "works", 34, kept, "The projects came in a heap. The same cure: the skills each was built with.", (project) => project.title);
  const entries: Entry[] = [
    ...firstScreen,
    ...jobs.entries,
    ...projects.entries,
    { key: "run", track: "run", before: ["Everything is fixed. Now check it all once more."], cmd: RUN, out: "checking", a: 0.04, b: 0.16, c: 0.19 },
  ];
  const parts = ["About", ...(jobs.items.length ? ["Experience"] : []), ...(projects.items.length ? ["Projects"] : [])];
  const tools = content.skills.filter((skill) => skill.group === "tools");

  // The page has its own palette, and the pointer takes its colours from the page. Both go back on leaving.
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.dataset.look = "fix";
    return () => {
      delete html.dataset.look;
      let stored = "light";
      try {
        stored = localStorage.getItem("theme") === "dark" ? "dark" : "light";
      } catch {
        // Storage can be blocked; light is the default.
      }
      html.dataset.theme = stored;
    };
  }, []);
  useLayoutEffect(() => {
    live.current = { way, version: live.current.version + 1 };
    if (!addressRead.current) return;
    window.history.replaceState(null, "", way === "works" ? window.location.pathname : `?way=${way}`);
  }, [way]);

  useEffect(() => {
    if (!root.current) return;
    // The address can open a given way: ?way=broken
    const wanted = new URLSearchParams(window.location.search);
    const first = requestAnimationFrame(() => {
      addressRead.current = true;
      const asked = wanted.get("way");
      if (asked === "works" || asked === "broken") setWay(asked);
    });
    const stop = startRuntime(root.current, live, { choose: setWay });
    return () => {
      cancelAnimationFrame(first);
      stop();
    };
  }, []);

  /** Where the first screen starts: just past the opening. */
  const toContent = (smoothly: boolean) => {
    const opening = root.current?.querySelector<HTMLElement>(".fx-open");
    if (!opening) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: opening.getBoundingClientRect().bottom + window.scrollY, behavior: smoothly && !calm ? "smooth" : "instant" });
  };
  /** Through an opening: the choice is taken in at once, then the page scrolls into it. */
  const enter = (next: Way) => {
    flushSync(() => setWay(next));
    toContent(true);
  };
  /** From one site to the other, at its first screen. The content, the place and the colours change in the same step: nothing is seen in the other site's colours. */
  const switchTo = (next: Way) => {
    flushSync(() => setWay(next));
    toContent(false);
  };
  const other: Way = way === "works" ? "broken" : "works";
  const broken = way === "broken";

  return (
    <div className={`fx ${fonts}`} ref={root} data-way={way}>
      <Melt />
      <canvas className="fx-grain" aria-hidden="true" data-lens-skip="" />
      <div className="fx-air" aria-hidden="true" />
      <header className="fx-top">
        <p className="fx-brand">
          <strong>{content.name}</strong>
          <span>{content.role}</span>
        </p>
        <div className="fx-switch" role="group" aria-label="Which site">
          {WAYS.map((item) => (
            <button type="button" key={item} aria-pressed={way === item} onClick={() => switchTo(item)}>
              {item === "works" ? "It works" : "It’s broken"}
            </button>
          ))}
        </div>
      </header>

      {/* The terminal of the broken site: every skill is added here. Its whole transcript is written out below; the
          page's script shows it line by line as the scroll, or the visitor's own typing, gets to it, and keeps the sign
          of every skill added so far. All of it is said in words in the page itself. */}
      {broken ? (
        <div className="fx-term" aria-hidden="true" data-term="" data-cursor="run">
          <div className="fx-term-top">
            <ul className="fx-kept">
              {kept.map((skill) => (
                <li key={skill.name} data-kept={skill.name} data-group={skill.group}>
                  <Sign skill={skill} />
                  <span>{skill.name}</span>
                </li>
              ))}
            </ul>
            <p className="fx-term-count">
              <strong data-tally="">0</strong> added
            </p>
          </div>
          <div className="fx-term-log">
            <ol className="fx-term-lines">
              {entries.map((entry) => [
                ...entry.before.map((text, index) => (
                  <li className="fx-ln" key={`${entry.key}-note-${index}`} data-kind="note" data-for={entry.key}>
                    {text}
                  </li>
                )),
                <li
                  className="fx-ln"
                  key={entry.key}
                  data-kind="cmd"
                  data-entry={entry.key}
                  data-track={entry.track}
                  data-a={four(entry.a)}
                  data-b={four(entry.b)}
                  data-c={four(entry.c)}
                  data-add={entry.add?.name}
                  data-use={entry.use?.map((skill) => skill.name).join("|")}
                >
                  {entry.cmd}
                </li>,
                <li className="fx-ln" key={`${entry.key}-out`} data-kind="out" data-for={entry.key}>
                  {entry.out}
                </li>,
              ])}
            </ol>
          </div>
          {/* The line being typed. The page's script gives it the command, how many of its letters are typed, and a
              hint; the styles draw the typed letters, the caret and the rest of the command (as what to type) from those. */}
          <p className="fx-term-now">
            <span className="fx-term-cmd" data-cmd-line="" data-cmd="">
              <i className="fx-term-caret" />
            </span>
            <span className="fx-term-hint" data-hint="" />
          </p>
        </div>
      ) : null}

      <main id="main" className="fx-main">
        {/* The opening: two ways in. */}
        <section className="fx-open" aria-labelledby="fx-name">
          <div className="fx-open-stage" data-lens-clear="">
            <div className="fx-scene" data-lens-clear="" />
            <div className="fx-title">
              <h1 id="fx-name" className="fx-name" aria-label={content.name}>
                {[...content.name].map((letter, index) => (
                  <span key={index} aria-hidden="true" data-stretch="" style={vars({ "--i": index })}>
                    {letter === " " ? "\u00a0" : letter}
                  </span>
                ))}
              </h1>
              <p className="fx-role">{content.role}</p>
            </div>
            <p className="fx-ask" id="fx-ask">
              Two ways in. Choose one, then scroll.
            </p>
            <div className="fx-doors" role="group" aria-labelledby="fx-ask">
              <button type="button" className="fx-door" data-door="works" data-cursor="enter" onClick={() => enter("works")}>
                <span className="fx-pill" aria-hidden="true" />
                <span className="fx-door-name">It works</span>
                <span className="fx-door-sub">The site, tested and whole</span>
              </button>
              <button type="button" className="fx-door" data-door="broken" data-cursor="enter" onClick={() => enter("broken")}>
                <span className="fx-pill" aria-hidden="true" />
                <span className="fx-door-name">It’s broken</span>
                <span className="fx-door-sub">The site before testing. Fix it with me</span>
              </button>
            </div>
            <div className="fx-flood" aria-hidden="true" />
          </div>
        </section>

        {/* 01 · About. */}
        {broken ? (
          <section className="fx-fix" aria-label="About: the first screen, broken, and the skills that fix it">
            <div className="fx-fix-stage">
              <Screen content={content} />
              <svg className="fx-beam" aria-hidden="true">
                <path pathLength={1} />
              </svg>
              <div className="fx-pulse" aria-hidden="true" />

              {/* What each added skill does, in words. Where the page moves, the terminal says the same. */}
              <ol className="fx-says" aria-label="Skills added, and what each fixed">
                <li data-say="plain" className="fx-say-plain">
                  <span>This screen arrived broken. These skills fixed it, in this order.</span>
                </li>
                {steps.map((step, index) => (
                  <li key={step.skill} data-say={index} data-skill={step.skill} data-entry={`fix-${index}`} data-marks={step.marks} data-fixes={step.fixes} data-checks={step.checks}>
                    <strong>+ {step.skill}</strong>
                    <span>
                      {step.says} Result: {step.result}.
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        ) : (
          <section className="fx-calm" aria-label="About">
            <Screen content={content} />
          </section>
        )}

        {/* 02 · Experience: a line of time. One job at a time, the earliest first, moving sideways. */}
        {jobs.items.length ? (
          <section className="fx-jobs" aria-labelledby="fx-jobs-title" style={vars({ "--n": jobs.items.length, "--len": jobs.total })}>
            <div className="fx-jobs-stage">
              <h2 className="fx-label fx-stage-label" id="fx-jobs-title">
                02 · Experience
                <span className="fx-count" aria-hidden="true" data-count="" />
              </h2>
              <ol className="fx-jobs-row">
                {jobs.items.map((job) => (
                  <li className="fx-job" key={job.id} data-job="" data-len={job.stop.len} data-from={four(job.stop.from)} data-to={four(job.stop.to)} data-slide={four(job.stop.slide)}>
                    <div className="fx-job-in">
                      <p className="fx-job-when fx-field">
                        <span className="fx-bad" aria-hidden="true">
                          Invalid Date
                        </span>
                        <span className="fx-good">
                          {job.period} · {job.kind}
                        </span>
                      </p>
                      <h3 className="fx-job-role">
                        <Loose text={job.role} by="letter" />
                      </h3>
                      <p className="fx-job-at">{job.company}</p>
                    </div>
                    {/* Beside it: what the job was, and the skills used in it. */}
                    <div className="fx-job-more">
                      <p className="fx-job-line">{job.line}</p>
                      <Tools skills={job.placed} />
                    </div>
                  </li>
                ))}
              </ol>
              {/* The line of time itself: every job on it, in order. It fills as the page goes along it, and a press on a job goes to it.
                  It only shows where the page moves; the jobs above are the same list. */}
              <nav className="fx-rail" aria-label="Jobs, in order of time">
                <ol>
                  {jobs.items.map((job, index) => (
                    <li key={job.id}>
                      <button type="button" data-rail={index} data-cursor="go">
                        <i className="fx-rail-bar" aria-hidden="true" />
                        <span className="fx-rail-when">{job.period}</span>
                        <span className="fx-rail-at">{job.company}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>
            </div>
          </section>
        ) : null}

        {/* 03 · Projects: sheets that pass by, one in front at a time. */}
        {projects.items.length ? (
          <section className="fx-works" aria-labelledby="fx-works-title" style={vars({ "--n": projects.items.length, "--len": projects.total })}>
            <div className="fx-works-stage">
              <h2 className="fx-label fx-stage-label" id="fx-works-title">
                03 · Projects
                <span className="fx-count" aria-hidden="true" data-count="" />
              </h2>
              <ul className="fx-cards">
                {projects.items.map((project, index) => (
                  <li
                    className="fx-card"
                    key={project.id}
                    data-card=""
                    data-len={project.stop.len}
                    data-from={four(project.stop.from)}
                    data-to={four(project.stop.to)}
                    data-slide={four(project.stop.slide)}
                    // Where it lies in the heap while it waits: side by side with the others, none on another, each at its own slant.
                    style={vars({
                      "--i": index,
                      "--hx": `${((index - (projects.items.length - 1) / 2) * Math.min(40, 80 / Math.max(1, projects.items.length - 1))).toFixed(1)}vw`,
                      "--hy": `${Math.round(31 + chance(index, 6) * 5)}vh`,
                      "--hr": `${Math.round((chance(index, 7) - 0.5) * 16)}deg`,
                    })}
                  >
                    <a className="fx-card-in" href={`/projects/${project.slug}`} data-cursor="open">
                      <span className="fx-card-n" aria-hidden="true">
                        {two(index + 1)}
                      </span>
                      <h3 className="fx-card-title">{project.title}</h3>
                      <p className="fx-card-sum">{project.summary}</p>
                      <Tools skills={project.placed} />
                      <span className="fx-card-go">
                        Open the project
                        <Arrow />
                      </span>
                      <span className="fx-card-bad" aria-hidden="true">
                        404 · not found
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        {/* Only where the site was broken: everything checked once more, scanned, and then it works. */}
        {broken ? (
          <section className="fx-run" aria-labelledby="fx-run-title">
            <div className="fx-run-stage">
              <p className="fx-label fx-stage-label">Regression</p>
              <div className="fx-run-in">
                <h2 className="fx-run-title" id="fx-run-title">
                  Everything is fixed. Now check it all once more.
                </h2>
                {/* What to do here, said first and plainly. */}
                <p className="fx-run-do" aria-hidden="true">
                  <span className="fx-by-mouse">Hold the magnifier on each part until its ring closes.</span>
                  <span className="fx-by-touch">Tap each part to check it.</span>
                  <small>Or keep scrolling, and I run the checks for you.</small>
                </p>
                {/* The parts that were fixed. The visitor checks each again by holding the pointer on it (or pressing it);
                    scrolling on runs the checks without that. Read aloud, each is simply still fixed. */}
                <ul className="fx-run-parts">
                  {parts.map((name) => (
                    <li className="fx-run-part" key={name} data-run-part="" data-cursor="hold">
                      <svg className="fx-run-ring" viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="12" cy="12" r="9.5" />
                        <circle cx="12" cy="12" r="9.5" pathLength={1} />
                        <path d="M7.6 12.4l3 3 5.8-6.4" pathLength={1} />
                      </svg>
                      <span className="fx-run-name">
                        <Loose text={name} by="letter" />
                      </span>
                      <span className="fx-run-state">
                        <span className="fx-run-was" aria-hidden="true">
                          <span className="fx-by-mouse">hold to check</span>
                          <span className="fx-by-touch">tap to check</span>
                        </span>
                        <span className="fx-run-busy" aria-hidden="true">
                          checking, keep holding
                        </span>
                        <span className="fx-run-now">still fixed</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="fx-run-score" aria-hidden="true">
                  <strong data-run-count="">0</strong> of {parts.length} checked
                  <span className="fx-run-scanning">Scanning the whole page</span>
                </p>
              </div>
              {/* Once every part is checked, one line of light goes down the whole screen before the site is called working. */}
              <div className="fx-run-scan" aria-hidden="true">
                <i />
              </div>
              <div className="fx-run-flood" aria-hidden="true" />
              <p className="fx-run-done">It works.</p>
            </div>
          </section>
        ) : null}

        {/* 04 · Skills: the tools, loose. */}
        {tools.length ? <Cloud tools={tools} broken={broken} /> : null}

        {/* 05 · Certificates: a wheel, one in front at a time, and the picture of the one in front beside it. */}
        {content.certifications.length ? (
          <section className="fx-certs" aria-labelledby="fx-certs-title" style={vars({ "--n": content.certifications.length })}>
            <div className="fx-certs-stage">
              <h2 className="fx-label fx-stage-label" id="fx-certs-title">
                05 · Certificates
                <span className="fx-count" aria-hidden="true" data-count="" />
              </h2>
              <ol className="fx-wheel">
                {content.certifications.map((item) => (
                  <li key={item.id} data-cert="">
                    <span className="fx-cert-name">{item.name}</span>
                    {item.issuer ? <span className="fx-cert-by">{item.issuer}</span> : null}
                    {item.image ? (
                      // Pointed at or pressed, the picture comes to the middle of the screen, large enough to read.
                      <button type="button" className="fx-cert-pic" data-cert-pic="" data-cursor="open" aria-label={`Enlarge the picture of the ${item.name} certificate`}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- a picture from the dashboard, served by /media */}
                        <img src={item.image} alt={`${item.name} certificate`} loading="lazy" decoding="async" />
                      </button>
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          </section>
        ) : null}

        {/* 06 · Education and languages. */}
        {content.education.length || content.languages.length ? (
          <section className="fx-school" aria-labelledby="fx-school-title">
            <h2 className="fx-label" id="fx-school-title">
              06 · Education and languages
            </h2>
            {content.education.map((item) => {
              // "Bachelor of Engineering (BE), Computer Engineering": the degree, then what it is in.
              const [degree, ...field] = item.degree.split(/,\s*/);
              return (
                <div className="fx-degree" key={item.id}>
                  <p className="fx-degree-name">{degree}</p>
                  {field.length ? <p className="fx-degree-field">{field.join(", ")}</p> : null}
                  <p className="fx-degree-at">
                    {item.school}
                    <span>{item.year}</span>
                  </p>
                </div>
              );
            })}
            {content.languages.length ? (
              // Each language is written as heavily as it is spoken well.
              <ul className="fx-tongues" aria-label="Languages">
                {content.languages.map((item, index) => (
                  <li key={item.id} style={vars({ "--w": weightOf(item.level), "--i": index })}>
                    <span className="fx-tongue">
                      <Wide text={item.name} />
                    </span>
                    <span className="fx-tongue-level">{item.level}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        {/* 07 · Contact. */}
        <section className="fx-contact" aria-labelledby="fx-contact-title">
          <p className="fx-label">07 · Contact</p>
          <h2 className="fx-contact-title" id="fx-contact-title">
            {broken ? "It works now. Write to me." : "Write to me."}
          </h2>
          <a className="fx-mail" href={`mailto:${content.email}`} aria-label={content.email} data-cursor="write">
            {[...content.email].map((letter, index) => (
              <span key={index} aria-hidden="true" data-stretch="">
                {letter}
              </span>
            ))}
          </a>
          <Letter send={send} email={content.email} />
          <p className="fx-contact-links">
            <Social name="LinkedIn" href={content.linkedinUrl} />
            <Social name="GitHub" href={content.githubUrl} />
            {content.hasCv ? (
              <a className="fx-link" href="/cv">
                Download my CV
              </a>
            ) : null}
          </p>
          <p className="fx-end-links">
            <button type="button" className="fx-quiet" onClick={() => switchTo(other)}>
              {other === "works" ? "See the site that works" : "See it broken, and fix it"}
            </button>
            <button type="button" className="fx-quiet" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
              Back to the two openings
            </button>
          </p>
        </section>
      </main>

      {/* A certificate's picture, brought to the middle of the screen. The page's script fills and moves it. */}
      <div className="fx-pop" aria-hidden="true" data-cursor="close">
        <div className="fx-pop-shade" />
        {/* eslint-disable-next-line @next/next/no-img-element -- a copy of the picture pointed at; the script sets it */}
        <img className="fx-pop-pic" alt="" />
      </div>

      {/* In the broken site: the mascot, who types the skills in. Pressed, it changes its outfit; held, it can be carried
          anywhere and thrown. What it flies and floats under is drawn here; the page's script ties it to its hands. */}
      <div className="fx-buddy" aria-hidden="true">
        {/* It walks along the bottom of the screen: the page's script moves this part. */}
        <div className="fx-buddy-in">
          <div className="fx-buddy-fig">
            <svg className="fx-rig" focusable="false">
              <g data-rig="chute">
                <line />
                <line />
                <line />
                <line />
                <g data-canopy="">
                  <path className="fx-rig-light" d="M-78 0Q-74-64 0-64Q74-64 78 0Q58-13 39 0Q19.5-13 0 0Q-19.5-13-39 0Q-58-13-78 0Z" />
                  <path className="fx-rig-blue" d="M-39 0Q-36-52 0-64Q-14-40-0 0Q-19.5-13-39 0ZM39 0Q58-13 78 0Q74-48 42-60Q52-34 39 0Z" />
                </g>
              </g>
              <g data-rig="balloons">
                <path className="fx-rig-string" d="M0 0Q-8-50-24-92M0 0Q4-60 6-114M0 0Q14-46 32-86" />
                <ellipse className="fx-rig-light" cx="-26" cy="-114" rx="19" ry="23" />
                <ellipse className="fx-rig-blue" cx="6" cy="-138" rx="20" ry="24" />
                <ellipse className="fx-rig-pale" cx="34" cy="-108" rx="18" ry="22" />
              </g>
            </svg>
            <canvas className="fx-buddy-canvas" />
            <div className="fx-buddy-hit" data-buddy-hit="" />
          </div>
        </div>
      </div>
      {/* Now and then a bug crawls along the bottom of the screen, or flies across it, and the mascot goes after it. */}
      <div className="fx-bug" aria-hidden="true" data-lens-skip="">
        <svg viewBox="0 0 40 30" focusable="false">
          <g className="fx-bug-wings">
            <ellipse cx="14" cy="9" rx="9" ry="5" />
            <ellipse cx="26" cy="9" rx="9" ry="5" />
          </g>
          <g className="fx-bug-legs">
            <path d="M12 17l-7 3M12 20l-6 6M27 17l7 3M27 20l6 6M19 21l-3 7M22 21l3 7" />
          </g>
          <ellipse className="fx-bug-body" cx="19" cy="16" rx="10" ry="7" />
          <path className="fx-bug-line" d="M19 9.5v13" />
          <circle className="fx-bug-body" cx="31" cy="14" r="4.2" />
          <path className="fx-bug-legs" d="M33 11l4-5M34.5 13l5-2" />
        </svg>
      </div>
      {/* The line of its fishing rod, cast at the pointer. */}
      <svg className="fx-cast" aria-hidden="true" data-lens-skip="" focusable="false">
        <path />
      </svg>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { startRuntime, type Live } from "./runtime";
import type { Look, Tone, View } from "./types";
import "./two-views.css";

// Prototype for phase 5c, kept apart from the real pages: one site with two views.
// User view (light): the site as normal, with one thing wrong on it.
// Tester view (dark): the same site through a bug's life, in eight steps. Each step shows one
// section. Once the bug is closed, the user view shows the letter fixed.
// The look: very heavy type against an italic serif, solid blocks of black, grey and blue,
// and a dotted grid that bends.

export type TwoViewsContent = {
  name: string;
  role: string;
  intro: string;
  about: string;
  email: string;
  linkedinUrl: string;
  githubUrl: string;
  jobs: { id: string; role: string; company: string; period: string }[];
  skills: { id: string; name: string; group: "languages" | "tools" | "practices" }[];
  projects: { id: string; slug: string; title: string; summary: string }[];
  certifications: { id: string; name: string; issuer: string }[];
  education: { id: string; text: string }[];
  languages: { id: string; text: string }[];
};

type Line =
  | "hint"
  | "openHeavy"
  | "openLight"
  | "openHint"
  | "walk"
  | "found"
  | "inspect"
  | "investigate"
  | "manual"
  | "automation"
  | "report"
  | "evidence"
  | "fixSent"
  | "reopened"
  | "passed"
  | "certified"
  | "regression"
  | "approved"
  | "closed"
  | "endTwist"
  | "endDark"
  | "fixedHint"
  | "fixedEnd";
/** Two voices to compare. All of it is placeholder wording for Hani to check. */
const COPY: Record<Tone, Record<Line, string>> = {
  playful: {
    hint: "Something on this page is off. Can you spot it?",
    openHeavy: "Same site.",
    openLight: "Now let’s break it.",
    openHint: "Scroll, and I start walking",
    walk: "So far, so good. Every letter gets a look.",
    found: "Found one.",
    inspect: "Hold still. Let’s look closer.",
    investigate: "Where did it come from? Follow it back through the history.",
    manual: "By hand first. Explore it, try to break it, walk it from A to Z.",
    automation: "Then automate it, so every check runs again on every change.",
    report: "Write it down so anyone can see it again: clear steps, and evidence.",
    evidence: "Bigger work gets the same care. The evidence:",
    fixSent: "The developer sends a fix. Don’t take it on trust.",
    reopened: "Not quite. Now it leans the other way. Reopened.",
    passed: "Second fix. It stands straight. Passes.",
    certified: "Checked against a standard myself:",
    regression: "One fix can break something else. So check the whole site again.",
    approved: "Nothing else broke. Approved.",
    closed: "Bug closed. If your product needs this kind of care, write to me.",
    endTwist: "Almost everything.",
    endDark: "Let’s look closer.",
    fixedHint: "Fixed. Thank you for testing.",
    fixedEnd: "This time it was checked.",
  },
  calm: {
    hint: "One detail on this page is wrong.",
    openHeavy: "The same site,",
    openLight: "seen by a tester.",
    openHint: "Scroll to follow the check",
    walk: "First, go through the page and look at every detail.",
    found: "Bug found",
    inspect: "Next, inspect it.",
    investigate: "Then find where it started: go back through the history.",
    manual: "Manual testing: explore, look for ways to break it, and walk each flow from A to Z.",
    automation: "Automation: the same checks, run again on every change.",
    report: "Report it with clear steps and evidence.",
    evidence: "The same care, on larger work:",
    fixSent: "A fix arrives. Test it again against the acceptance criteria.",
    reopened: "It fails: the letter now leans the other way. The bug is reopened.",
    passed: "The second fix passes.",
    certified: "Certifications:",
    regression: "Regression: check the whole site again, so the fix broke nothing else.",
    approved: "Nothing else changed. Approved.",
    closed: "The bug is closed. To work together, write to me.",
    endTwist: "A tester checks anyway.",
    endDark: "Look closer.",
    fixedHint: "The bug is fixed.",
    fixedEnd: "Tested and fixed.",
  },
};

const STEPS = [
  { name: "Found", shows: "Opening" },
  { name: "Inspect", shows: "About" },
  { name: "Investigate", shows: "Experience" },
  { name: "Test", shows: "Skills" },
  { name: "Report", shows: "Projects" },
  { name: "Retest", shows: "Certifications" },
  { name: "Regression", shows: "The whole site" },
  { name: "Closed", shows: "Contact" },
];
const GROUPS = { languages: "Languages", tools: "Tools", practices: "Practices" } as const;
const two = (value: number) => String(value).padStart(2, "0");
const count = (value: number, one: string, many: string) => `${value} ${value === 1 ? one : many}`;
const vars = (values: Record<string, string | number>) => values as React.CSSProperties;

/** The letter that is wrong: the last "y", or the last letter of a name without one. */
function wrongLetter(name: string) {
  const letters = [...name];
  const y = letters.map((letter) => letter.toLowerCase()).lastIndexOf("y");
  if (y >= 0) return y;
  for (let index = letters.length - 1; index >= 0; index -= 1) if (letters[index].trim()) return index;
  return -1;
}

function Beetle({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" fill="none">
        <path d="M21 30 9 24M20 39H6M21 47 9 54M43 30l12-6M44 39h14M43 47l12 7M28 13l-5-8M36 13l5-8" />
      </g>
      <g fill="currentColor">
        <ellipse cx="32" cy="39" rx="13" ry="17" />
        <ellipse cx="32" cy="18" rx="8" ry="6.5" />
      </g>
    </svg>
  );
}

function Arrow({ down }: { down?: boolean }) {
  return (
    <svg className="tv-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" aria-hidden="true">
      <path d={down ? "M12 4v15M5 13l7 7 7-7" : "M4 12h15M13 5l7 7-7 7"} />
    </svg>
  );
}

/** A very large word whose letters rise into place, one after the other, when it is reached. */
function Giant({ as: Tag = "h2", id, children }: { as?: "h2" | "p"; id?: string; children: string }) {
  return (
    <Tag id={id} className="tv-giant" data-reveal="" aria-label={children}>
      {[...children].map((letter, index) => (
        <span key={index} aria-hidden="true" style={vars({ "--i": index })}>
          {letter === " " ? "\u00a0" : letter}
        </span>
      ))}
    </Tag>
  );
}

function Section({ id, number, word, aside, children }: { id: string; number: string; word: string; aside?: string; children: React.ReactNode }) {
  return (
    <section className={`tv-sec tv-sec-${id}`} id={`tv-${id}`} aria-labelledby={`tv-${id}-title`}>
      <header className="tv-sec-head">
        <Giant id={`tv-${id}-title`}>{word}</Giant>
        <p className="tv-sec-note">
          <span className="tv-m">{number}</span>
          {aside ? <em>{aside}</em> : null}
        </p>
      </header>
      {children}
    </section>
  );
}

/** The word of the name that holds the wrong letter, drawn large, with that letter marked. */
function WrongWord({ name, className }: { name: string; className: string }) {
  const wrong = wrongLetter(name);
  if (wrong < 0) return null;
  const letters = [...name];
  let from = wrong;
  while (from > 0 && letters[from - 1].trim()) from -= 1;
  let to = wrong;
  while (to < letters.length - 1 && letters[to + 1].trim()) to += 1;
  return (
    <span className={className} aria-hidden="true">
      {letters.slice(from, to + 1).map((letter, index) => (
        <span key={index} className={from + index === wrong ? "tv-w-off" : undefined}>
          {letter}
        </span>
      ))}
    </span>
  );
}

function Works({ projects }: { projects: TwoViewsContent["projects"] }) {
  return (
    <ul className="tv-works">
      {projects.map((project, index) => (
        <li key={project.id} data-par={["0.05", "-0.04", "0.07"][index % 3]}>
          <span className="tv-m">{two(index + 1)}</span>
          <h3 className="tv-work-title">
            <Link href={`/projects/${project.slug}`} prefetch={false}>
              {project.title}
            </Link>
          </h3>
          <p>{project.summary}</p>
          <Arrow />
        </li>
      ))}
    </ul>
  );
}

function Certificates({ items }: { items: TwoViewsContent["certifications"] }) {
  return (
    <ol className="tv-jobs tv-certs">
      {items.map((item, index) => (
        <li key={item.id} data-reveal="" style={vars({ "--i": index })}>
          <span className="tv-m">{two(index + 1)}</span>
          <span className="tv-job-co">{item.name}</span>
          <span className="tv-m">{item.issuer}</span>
        </li>
      ))}
    </ol>
  );
}

function ContactBlock({ content }: { content: TwoViewsContent }) {
  return (
    <div className="tv-contact" data-reveal="">
      <a className="tv-mail" href={`mailto:${content.email}`}>
        {content.email}
      </a>
      <ul className="tv-links">
        <li>
          <a href={content.linkedinUrl}>LinkedIn</a>
        </li>
        <li>
          <a href={content.githubUrl}>GitHub</a>
        </li>
      </ul>
    </div>
  );
}

type From = { x: number; y: number };
const centreOf = (element: Element): From => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

function UserView({ content, tone, fixed, onTester }: { content: TwoViewsContent; tone: Tone; fixed: boolean; onTester: (from?: From) => void }) {
  const copy = COPY[tone];
  const wrong = fixed ? -1 : wrongLetter(content.name);
  const fromButton = (event: React.MouseEvent<HTMLElement>) => onTester(centreOf(event.currentTarget));
  // The name is set on two blocks: its first word on one, the rest on the other.
  const gap = content.name.indexOf(" ");
  const parts = gap < 0 ? [{ text: content.name, start: 0 }] : [{ text: content.name.slice(0, gap), start: 0 }, { text: content.name.slice(gap + 1), start: gap + 1 }];
  return (
    <>
      <section className="tv-hero" aria-labelledby="tv-name">
        <h1 id="tv-name" className="tv-name" aria-label={content.name}>
          {parts.map((part, row) => (
            <span className={row ? "tv-b tv-b-d" : "tv-b tv-b-a"} key={part.start} data-lift={row ? "-0.05" : "0.1"}>
              {[...part.text].map((letter, index) => {
                const off = part.start + index === wrong;
                return (
                  <span className={off ? "tv-l tv-off" : "tv-l"} key={index} data-stretch="" style={vars({ "--i": part.start + index })}>
                    <span aria-hidden="true">{letter === " " ? "\u00a0" : letter}</span>
                    {off ? (
                      <button type="button" className="tv-bug" onClick={fromButton} aria-label="Something is wrong with this letter. Look closer.">
                        <Beetle />
                      </button>
                    ) : null}
                  </span>
                );
              })}
            </span>
          ))}
        </h1>
        <div className="tv-b-m" data-lens-clear="" data-lift="0.03">
          <p className="tv-say" data-bend="0.08">
            {fixed ? copy.fixedHint : copy.hint}
          </p>
          <canvas data-portrait="hello" aria-hidden="true" />
        </div>
        <div className="tv-b-t" data-reveal="" style={vars({ "--i": 5 })}>
          <p className="tv-role">{content.role}</p>
          <p className="tv-intro">{content.intro}</p>
        </div>
        <div className="tv-choice" role="group" aria-labelledby="tv-choice-title" data-reveal="" style={vars({ "--i": 7 })}>
          <p id="tv-choice-title" className="tv-choice-title">
            How do you want to see it?
          </p>
          <a className="tv-pick" href="#tv-about">
            <span className="tv-pick-main">Use the site</span>
            <span className="tv-pick-sub">Scroll and read. Everything works.</span>
            <Arrow down />
          </a>
          <button type="button" className="tv-pick tv-pick-blue" onClick={fromButton}>
            <span className="tv-pick-main">{fixed ? "See how it was found" : "Break it to improve it"}</span>
            <span className="tv-pick-sub">{fixed ? "The bug’s life, from found to closed." : "See it the way a tester does."}</span>
            <Arrow />
          </button>
        </div>
      </section>

      <Section id="about" number="01" word="About">
        <div className="tv-about">
          <div className="tv-about-text" data-par="0.03">
            {content.about.split(/\n+/).map((paragraph, index) => (
              <p className="tv-lead" key={index} data-reveal="" style={vars({ "--i": index })}>
                {paragraph}
              </p>
            ))}
          </div>
          <ul className="tv-about-facts" data-par="-0.06">
            {[...content.education, ...content.languages].map((item) => (
              <li key={item.id}>{item.text}</li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="experience" number="02" word="Experience">
        <ol className="tv-jobs">
          {content.jobs.map((job, index) => (
            <li key={job.id} data-reveal="" style={vars({ "--i": index })}>
              <span className="tv-m">{two(index + 1)}</span>
              <span className="tv-job-role">{job.role}</span>
              <span className="tv-job-co">{job.company}</span>
              <span className="tv-m">{job.period}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="skills" number="03" word="Skills">
        {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((group) => {
          const items = content.skills.filter((skill) => skill.group === group);
          return items.length ? (
            <ul className="tv-wall" key={group} aria-labelledby={`tv-skills-${group}`}>
              <li className="tv-cell tv-cell-head" data-reveal="">
                <h3 id={`tv-skills-${group}`}>{GROUPS[group]}</h3>
              </li>
              {items.map((skill, index) => (
                <li className="tv-cell" key={skill.id} data-reveal="" style={vars({ "--i": (index % 8) + 1 })}>
                  {skill.name}
                </li>
              ))}
            </ul>
          ) : null;
        })}
      </Section>

      <Section id="projects" number="04" word="Projects">
        <Works projects={content.projects} />
      </Section>

      {content.certifications.length ? (
        <Section id="certifications" number="05" word="Certified">
          <Certificates items={content.certifications} />
        </Section>
      ) : null}

      <Section id="contact" number={content.certifications.length ? "06" : "05"} word="Contact">
        <ContactBlock content={content} />
      </Section>

      {fixed ? (
        // After the bug is closed the page simply ends: nothing is wrong any more.
        <section className="tv-end-fixed" aria-label="The end of the page">
          <p className="tv-giant tv-end-word">Everything worked.</p>
          <p className="tv-end-twist">{copy.fixedEnd}</p>
          <button type="button" className="tv-pick tv-pick-small" onClick={fromButton}>
            <span className="tv-pick-main">See the tester view again</span>
            <Arrow />
          </button>
        </section>
      ) : (
        // The twist: the page ends, a beetle walks in, and the dark of the tester view opens under it.
        <section className="tv-end" aria-label="The end of the page">
          <div className="tv-end-pin">
            <div className="tv-end-text">
              <p className="tv-giant tv-end-word">Everything worked.</p>
              <p className="tv-end-twist">{copy.endTwist}</p>
              <button type="button" className="tv-pick tv-pick-blue tv-end-skip" onClick={fromButton}>
                <span className="tv-pick-main">Switch to the tester view</span>
              </button>
            </div>
            <Beetle className="tv-end-bug" />
            <div className="tv-end-hole" aria-hidden="true">
              <p className="tv-end-dark">{copy.endDark}</p>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

/** The heading of a step of the tester view: the step, very large, and the section it shows. */
function StepHead({ n }: { n: number }) {
  const step = STEPS[n - 1];
  return (
    <header className="tv-sec-head">
      <Giant id={`tv-t-${n}-title`}>{step.name}</Giant>
      <p className="tv-sec-note">
        <span className="tv-m">
          Step {n} of {STEPS.length}
        </span>
        <em>{step.shows}</em>
      </p>
    </header>
  );
}

/** Shows from one point of a pinned stretch of the page to another (0 to 1). */
const at = (from: number, to: number) => vars({ "--from": from, "--to": to });

function TesterView({ content, tone, onUser }: { content: TwoViewsContent; tone: Tone; onUser: (from?: From) => void }) {
  const copy = COPY[tone];
  const wrong = wrongLetter(content.name);
  const letter = wrong < 0 ? "" : [...content.name][wrong];
  const bug = `The “${letter}” in the name leans to one side`;
  const skills = (group: keyof typeof GROUPS) => content.skills.filter((skill) => skill.group === group);
  const byHand = skills("practices");
  const byScript = (["languages", "tools"] as const).map((group) => ({ group, items: skills(group) })).filter((wall) => wall.items.length);
  // What the regression run goes through: every section of the site.
  const sections = [
    { name: "Opening", what: "name and role" },
    { name: "About", what: "the text" },
    { name: "Experience", what: count(content.jobs.length, "role", "roles") },
    { name: "Skills", what: count(content.skills.length, "skill", "skills") },
    { name: "Projects", what: count(content.projects.length, "project", "projects") },
    ...(content.certifications.length ? [{ name: "Certifications", what: count(content.certifications.length, "certification", "certifications") }] : []),
    { name: "Contact", what: "email and links" },
  ];

  /** The rail's links: a step can sit inside a pinned stretch, so its place is worked out here. */
  const jump = (n: number) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    const root = event.currentTarget.closest<HTMLElement>(".tv");
    if (!root) return;
    const top = (selector: string) => (root.querySelector(selector)?.getBoundingClientRect().top ?? 0) + window.scrollY;
    let to = 0;
    if (n === 2 && root.hasAttribute("data-still")) to = top(".tv-xray") - 70;
    else if (n === 2) {
      const track = root.querySelector<HTMLElement>(".tv-track");
      if (!track) return;
      const extra = parseFloat(track.style.getPropertyValue("--extra")) || 0;
      to = top(".tv-track") + (track.offsetHeight - window.innerHeight - extra) * 0.96;
    } else if (n > 2) to = top(`#tv-t-${n}`);
    event.preventDefault();
    window.scrollTo({ top: to, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  return (
    <>
      <div className="tv-track">
        <div className="tv-stage" data-lens-clear="">
          <div className="tv-canvas" data-lens-clear="" />
          <div className="tv-cap tv-cap-open" data-show="0,0.07">
            <h1 className="tv-hidden">
              {content.name}, {content.role}
            </h1>
            <p className="tv-statement">
              <span>{copy.openHeavy}</span> <em>{copy.openLight}</em>
            </p>
            <p className="tv-cap-hint tv-m">{copy.openHint}</p>
          </div>
          <p className="tv-cap tv-cap-line" data-show="0.13,0.4">
            {copy.walk}
          </p>
          <article className="tv-ticket" data-show="0.46,0.66" aria-labelledby="tv-ticket-title">
            <p className="tv-ticket-top">
              <Beetle />
              <span id="tv-ticket-title">{copy.found}</span>
            </p>
            <p className="tv-ticket-what">{bug}.</p>
            <dl>
              <div>
                <dt>Severity</dt>
                <dd>Low. It only looks wrong.</dd>
              </div>
              <div>
                <dt>Priority</dt>
                <dd>High. It is the first thing people see.</dd>
              </div>
              <div>
                <dt>Urgency</dt>
                <dd>Before the next release.</dd>
              </div>
            </dl>
          </article>
          <p className="tv-cap tv-cap-line" data-show="0.62,0.76">
            {copy.inspect}
          </p>

          {/* What the magnifier opens into: the About section with its inside showing. */}
          <div className="tv-xray" id="tv-t-2" data-state="shut">
            <div className="tv-xray-inner">
              <p className="tv-m tv-step">
                Step 2 of {STEPS.length} · Inspect
              </p>
              <div className="tv-inspect">
                <section className="tv-box tv-inspect-page" data-tag="section" data-measure="" aria-labelledby="tv-x-about">
                  <h2 id="tv-x-about" className="tv-giant tv-box" data-tag="h2" data-measure="">
                    About
                  </h2>
                  {content.about.split(/\n+/).map((paragraph, index) => (
                    <p className="tv-box tv-lead" data-tag="p" data-measure="" key={index}>
                      {paragraph}
                    </p>
                  ))}
                </section>
                <div className="tv-inspect-side">
                  <div className="tv-window tv-box" data-tag="canvas" data-measure="" data-lens-clear="">
                    <canvas data-portrait="inspect" aria-hidden="true" />
                  </div>
                  <section className="tv-props" aria-labelledby="tv-x-props">
                    <h3 id="tv-x-props">What is inside</h3>
                    <dl>
                      <div>
                        <dt>name</dt>
                        <dd>{content.name}</dd>
                      </div>
                      <div>
                        <dt>role</dt>
                        <dd>{content.role}</dd>
                      </div>
                      {content.education.map((item) => (
                        <div key={item.id}>
                          <dt>education</dt>
                          <dd>{item.text}</dd>
                        </div>
                      ))}
                      {content.languages.length ? (
                        <div>
                          <dt>languages</dt>
                          <dd>{content.languages.map((item) => item.text).join(", ")}</dd>
                        </div>
                      ) : null}
                      <div>
                        <dt>email</dt>
                        <dd>
                          <a href={`mailto:${content.email}`}>{content.email}</a>
                        </dd>
                      </div>
                    </dl>
                  </section>
                </div>
              </div>
            </div>
          </div>
          <div className="tv-ring" aria-hidden="true" />
        </div>
      </div>

      {/* Step 3. Investigate: back through the history, one job after the other, sideways. */}
      <section className="tv-act tv-trace" id="tv-t-3" data-act="3" aria-labelledby="tv-t-3-title">
        <StepHead n={3} />
        <div className="tv-pin" data-prog="pin" style={vars({ "--n": content.jobs.length })}>
          <div className="tv-pin-stage">
            <p className="tv-act-line">{copy.investigate}</p>
            <ol className="tv-strip">
              {content.jobs.map((job, index) => (
                <li key={job.id} style={vars({ "--i": index })}>
                  <span className="tv-m">
                    {two(index + 1)} · {job.period}
                  </span>
                  <span className="tv-strip-what">
                    <span className="tv-job-role">{job.role}</span>
                    <span className="tv-job-co">{job.company}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="tv-walkway" aria-hidden="true">
              <canvas data-portrait="walk" />
            </div>
          </div>
        </div>
      </section>

      {/* Step 4. Test: by hand (the cells give way under the pointer), then by a script (a frame
          runs through the cells by itself, again and again). */}
      <section className="tv-act tv-test" id="tv-t-4" data-act="4" aria-labelledby="tv-t-4-title">
        <StepHead n={4} />
        {byHand.length ? (
          <div className="tv-test-part">
            <div className="tv-say-row">
              <p className="tv-act-line" data-reveal="">
                {copy.manual}
              </p>
              <canvas className="tv-figure" data-portrait="inspect" aria-hidden="true" />
            </div>
            <ul className="tv-wall" aria-labelledby="tv-t-skills-practices">
              <li className="tv-cell tv-cell-head" data-reveal="">
                <h3 id="tv-t-skills-practices">{GROUPS.practices}</h3>
              </li>
              {byHand.map((skill, index) => (
                <li className="tv-cell" key={skill.id} data-reveal="" data-bend="0.17" style={vars({ "--i": (index % 8) + 1 })}>
                  {skill.name}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {byScript.length ? (
          <div className="tv-test-part">
            <p className="tv-act-line" data-reveal="">
              {copy.automation}
            </p>
            {byScript.map((wall, row) => {
              const before = byScript.slice(0, row).reduce((sum, earlier) => sum + earlier.items.length, 0);
              return (
                <ul className="tv-wall tv-wall-auto" key={wall.group} aria-labelledby={`tv-t-skills-${wall.group}`}>
                  <li className="tv-cell tv-cell-head" data-reveal="">
                    <h3 id={`tv-t-skills-${wall.group}`}>{GROUPS[wall.group]}</h3>
                  </li>
                  {wall.items.map((skill, index) => (
                    <li className="tv-cell" key={skill.id} data-reveal="" style={vars({ "--i": (index % 8) + 1, "--k": before + index })}>
                      {skill.name}
                    </li>
                  ))}
                </ul>
              );
            })}
          </div>
        ) : null}
      </section>

      {/* Step 5. Report: the bug written down with steps and evidence, then the projects. */}
      <section className="tv-act tv-report" id="tv-t-5" data-act="5" aria-labelledby="tv-t-5-title">
        <StepHead n={5} />
        <div className="tv-report-top">
          <article className="tv-sheet" data-reveal="" aria-labelledby="tv-sheet-title">
            <p className="tv-m">Bug report</p>
            <h3 id="tv-sheet-title" className="tv-sheet-title">
              {bug}
            </h3>
            <dl>
              <div>
                <dt>Steps</dt>
                <dd>
                  <ol>
                    <li>Open the home page.</li>
                    <li>Read the name.</li>
                    <li>Look at the “{letter}”.</li>
                  </ol>
                </dd>
              </div>
              <div>
                <dt>Expected</dt>
                <dd>Every letter stands straight.</dd>
              </div>
              <div>
                <dt>Actual</dt>
                <dd>The “{letter}” leans to one side.</dd>
              </div>
              <div>
                <dt>Evidence</dt>
                <dd>
                  <WrongWord name={content.name} className="tv-shot" />
                  <span className="tv-hidden">A picture of the name, with the leaning letter marked.</span>
                </dd>
              </div>
            </dl>
          </article>
          <p className="tv-act-line" data-reveal="">
            {copy.report}
          </p>
        </div>
        <p className="tv-act-line tv-act-gap" data-reveal="">
          {copy.evidence}
        </p>
        <Works projects={content.projects} />
      </section>

      {/* Step 6. Retest: the first fix fails (the letter now leans the other way), the second passes. */}
      <section className="tv-act tv-retest" id="tv-t-6" data-act="6" aria-labelledby="tv-t-6-title">
        <StepHead n={6} />
        <div className="tv-pin" data-prog="pin">
          <div className="tv-pin-stage">
            <div className="tv-fix-top">
              <div className="tv-stack">
                <p className="tv-act-line tv-at" style={at(-1, 0.3)}>
                  {copy.fixSent}
                </p>
                <p className="tv-act-line tv-at" style={at(0.32, 0.6)}>
                  {copy.reopened}
                </p>
                <p className="tv-act-line tv-at" style={at(0.66, 2)}>
                  {copy.passed}
                </p>
              </div>
              <p className="tv-status tv-m">
                <span>Status</span>
                <span className="tv-stack">
                  <strong className="tv-at" style={at(-1, 0.3)}>
                    Fix sent
                  </strong>
                  <strong className="tv-at" style={at(0.32, 0.52)}>
                    Reopened
                  </strong>
                  <strong className="tv-at" style={at(0.54, 0.66)}>
                    Second fix sent
                  </strong>
                  <strong className="tv-at" style={at(0.68, 2)}>
                    Retest passed
                  </strong>
                </span>
              </p>
            </div>
            <WrongWord name={content.name} className="tv-fix-word" />
            <section className="tv-criteria" aria-labelledby="tv-criteria-title">
              <h3 id="tv-criteria-title" className="tv-m">
                Acceptance criteria
              </h3>
              <ul>
                {["The letter stands straight", "It lines up with its neighbours", "Nothing else moved"].map((line, index) => (
                  <li key={line}>
                    <span className="tv-check" aria-hidden="true">
                      {index === 0 ? (
                        <i className="tv-at tv-x" style={at(0.3, 0.6)}>
                          ✕
                        </i>
                      ) : null}
                      <i className="tv-at" style={at(0.68 + index * 0.06, 2)}>
                        ✓
                      </i>
                    </span>
                    {line}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
        {content.certifications.length ? (
          <div className="tv-after">
            <p className="tv-act-line" data-reveal="">
              {copy.certified}
            </p>
            <Certificates items={content.certifications} />
          </div>
        ) : null}
      </section>

      {/* Step 7. Regression: every section of the site is checked again, one after the other. */}
      <section className="tv-act tv-regress" id="tv-t-7" data-act="7" aria-labelledby="tv-t-7-title">
        <StepHead n={7} />
        <div className="tv-pin" data-prog="pin">
          <div className="tv-pin-stage">
            <div className="tv-say-row">
              <div className="tv-stack">
                <p className="tv-act-line tv-at" style={at(-1, 0.86)}>
                  {copy.regression}
                </p>
                <p className="tv-act-line tv-at" style={at(0.9, 2)}>
                  {copy.approved}
                </p>
              </div>
              <canvas className="tv-figure" data-portrait="inspect" aria-hidden="true" />
            </div>
            <ol className="tv-map" style={vars({ "--n": sections.length })}>
              {sections.map((section, index) => (
                <li key={section.name} style={vars({ "--i": index })}>
                  <span className="tv-m">{two(index + 1)}</span>
                  <strong>{section.name}</strong>
                  <span className="tv-m">{section.what}</span>
                  <span className="tv-tick" aria-hidden="true">
                    ✓
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Step 8. Closed: the ticket with its whole life, and how to get in touch. */}
      <section className="tv-act tv-closed" id="tv-t-8" data-act="8" aria-labelledby="tv-t-8-title">
        <StepHead n={8} />
        <div className="tv-closed-top">
          <article className="tv-done" data-reveal="" aria-labelledby="tv-done-title">
            <p className="tv-ticket-top">
              <Beetle />
              <span id="tv-done-title">The bug</span>
            </p>
            <p className="tv-ticket-what">{bug}.</p>
            <ol className="tv-history tv-m" aria-label="What happened to it">
              {STEPS.map((step) => (
                <li key={step.name}>{step.name}</li>
              ))}
            </ol>
            <p className="tv-stamp">Closed</p>
          </article>
          <div className="tv-say-row">
            <p className="tv-act-line" data-reveal="">
              {copy.closed}
            </p>
            <canvas className="tv-figure tv-figure-tall" data-portrait="cheer" aria-hidden="true" />
          </div>
        </div>
        <ContactBlock content={content} />
        <p className="tv-closed-end">
          <button type="button" className="tv-pick" onClick={(event) => onUser(centreOf(event.currentTarget))}>
            <span className="tv-pick-main">See the site, fixed</span>
            <span className="tv-pick-sub">Back to the user view. The “{letter}” stands straight now.</span>
            <Arrow />
          </button>
        </p>
      </section>

      <nav className="tv-rail" aria-label="Steps of the bug’s life">
        <ol>
          {STEPS.map((step, index) => (
            <li key={step.name} data-n={index + 1}>
              <a href={index ? `#tv-t-${index + 1}` : "#main"} onClick={jump(index + 1)}>
                <span className="tv-rail-n">{index + 1}</span>
                <span className="tv-rail-name">{step.name}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}

const VIEWS: View[] = ["user", "tester"];
const LOOKS: Look[] = ["solid", "line"];
const TONES: Tone[] = ["playful", "calm"];
const pick = <T extends string>(value: string | null, from: T[], fallback: T) => (from.includes(value as T) ? (value as T) : fallback);

export function TwoViews({ content, fonts }: { content: TwoViewsContent; fonts: string }) {
  const [view, setView] = useState<View>("user");
  const [look, setLook] = useState<Look>("solid");
  const [tone, setTone] = useState<Tone>("playful");
  /** True once the bug's life has been followed to "closed": the user view then shows it fixed. */
  const [fixed, setFixed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const live = useRef<Live>({ view, look, tone, version: 0 });
  /** True once the address has been read, so that it is not overwritten before that. */
  const addressRead = useRef(false);

  // Light is the user view and dark is the tester view. The visitor's own theme comes back on leaving.
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.dataset.look = "mono";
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
    document.documentElement.dataset.theme = view === "tester" ? "dark" : "light";
    live.current = { view, look, tone, version: live.current.version + 1 };
    if (!addressRead.current) return;
    // The address follows the choices, so Back and a reload return to the same view.
    const query = new URLSearchParams();
    if (view !== "user") query.set("view", view);
    if (look !== "solid") query.set("look", look);
    if (tone !== "playful") query.set("tone", tone);
    if (fixed) query.set("fixed", "1");
    const text = query.toString();
    window.history.replaceState(null, "", text ? `?${text}` : window.location.pathname);
  }, [view, look, tone, fixed]);

  /** Changes the view. With a starting point, the new view spreads from it in a circle. */
  const go = useCallback((next: View, from?: From) => {
    const apply = () => {
      flushSync(() => setView(next));
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    const html = document.documentElement;
    if (!from || !document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    const radius = Math.hypot(Math.max(from.x, window.innerWidth - from.x), Math.max(from.y, window.innerHeight - from.y));
    html.dataset.themeSwitch = "";
    const transition = document.startViewTransition(apply);
    transition.ready
      .then(() =>
        html.animate(
          { clipPath: [`circle(0px at ${from.x}px ${from.y}px)`, `circle(${radius}px at ${from.x}px ${from.y}px)`] },
          { duration: 800, easing: "cubic-bezier(0.3, 0, 0, 1)", pseudoElement: "::view-transition-new(root)" },
        ),
      )
      .catch(() => undefined);
    void transition.finished.finally(() => delete html.dataset.themeSwitch);
  }, []);

  useEffect(() => {
    if (!root.current) return;
    // The address can open a given view, mascot and tone: ?view=tester&look=line&tone=calm&fixed=1
    const wanted = new URLSearchParams(window.location.search);
    const first = requestAnimationFrame(() => {
      addressRead.current = true;
      setView((now) => pick(wanted.get("view"), VIEWS, now));
      setLook((now) => pick(wanted.get("look"), LOOKS, now));
      setTone((now) => pick(wanted.get("tone"), TONES, now));
      if (wanted.get("fixed") === "1") setFixed(true);
    });
    const stop = startRuntime(root.current, content.name, live, { enterTester: () => go("tester"), closed: () => setFixed(true) });
    return () => {
      cancelAnimationFrame(first);
      stop();
    };
  }, [content.name, go]);

  const fromButton = (next: View) => (event: React.MouseEvent<HTMLElement>) => {
    if (next !== view) go(next, centreOf(event.currentTarget));
  };

  return (
    <div className={`tv ${fonts}`} ref={root} data-view={view} data-look={look} data-tone={tone}>
      <canvas className="tv-grid" aria-hidden="true" data-lens-skip="" />
      <header className="tv-top">
        <p className="tv-brand">
          <strong>{content.name}</strong>
          <em>{content.role}</em>
        </p>
        <p className="tv-meter tv-m" aria-hidden="true" />
        <div className="tv-switch" role="group" aria-label="View">
          <button type="button" aria-pressed={view === "user"} onClick={fromButton("user")}>
            User view
          </button>
          <button type="button" aria-pressed={view === "tester"} onClick={fromButton("tester")}>
            Tester view
          </button>
        </div>
      </header>

      <main id="main" className="tv-main">
        {view === "user" ? (
          <UserView content={content} tone={tone} fixed={fixed} onTester={(from) => go("tester", from)} />
        ) : (
          <TesterView
            content={content}
            tone={tone}
            onUser={(from) => {
              setFixed(true);
              go("user", from);
            }}
          />
        )}
      </main>

      {/* Not part of the design: switches for comparing the variations. */}
      <details className="tv-proto" data-lens-skip="">
        <summary>Prototype options</summary>
        <div role="group" aria-label="Mascot">
          <span>Mascot</span>
          {LOOKS.map((item) => (
            <button type="button" key={item} aria-pressed={look === item} onClick={() => setLook(item)}>
              {item === "solid" ? "Shaded" : "Line"}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Tone">
          <span>Tone</span>
          {TONES.map((item) => (
            <button type="button" key={item} aria-pressed={tone === item} onClick={() => setTone(item)}>
              {item === "playful" ? "Playful" : "Calm"}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Bug">
          <span>Bug</span>
          {[false, true].map((item) => (
            <button type="button" key={String(item)} aria-pressed={fixed === item} onClick={() => setFixed(item)}>
              {item ? "Fixed" : "Open"}
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}

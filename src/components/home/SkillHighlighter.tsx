"use client";

import { useEffect, useRef, useState } from "react";

// Hovering, focusing or tapping a skill marks the jobs and projects where it was used
// (data-highlight="match") and dims the rest ("dim"), and says so in a polite live line.
// A skill with a website is a link (hover or focus highlights; a click opens the site);
// one without is a button, and a tap or click pins its highlight until tapped again,
// Escape, or a click elsewhere.

const list = (names: string[]) =>
  names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

export function describeUse(skill: string, jobs: string[], projects: string[]): string {
  if (!jobs.length && !projects.length) return `${skill}: not linked to a job or project yet.`;
  if (!projects.length) return `${skill}: used at ${list(jobs)}.`;
  if (!jobs.length) return `${skill}: used in ${list(projects)}.`;
  return `${skill}: used at ${list(jobs)}, and in ${list(projects)}.`;
}

export function SkillHighlighter() {
  const [summary, setSummary] = useState("");
  const line = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let pinned: HTMLElement | null = null;
    let shown: HTMLElement | null = null;

    const clear = () => {
      if (shown?.tagName === "BUTTON") shown.setAttribute("aria-pressed", "false");
      shown = null;
      delete document.documentElement.dataset.highlighting;
      document.querySelectorAll<HTMLElement>("[data-highlight]").forEach((element) => element.removeAttribute("data-highlight"));
      setSummary("");
    };

    const show = (button: HTMLElement) => {
      const skill = button.closest<HTMLElement>("[data-skill-id]");
      if (!skill) return;
      if (shown?.tagName === "BUTTON") shown.setAttribute("aria-pressed", "false");
      shown = button;
      if (button.tagName === "BUTTON") button.setAttribute("aria-pressed", "true");
      const jobIds = new Set((skill.dataset.experienceIds ?? "").split(" ").filter(Boolean));
      const projectIds = new Set((skill.dataset.projectIds ?? "").split(" ").filter(Boolean));
      const jobs: string[] = [];
      const projects: string[] = [];
      document.querySelectorAll<HTMLElement>("[data-experience-id]").forEach((element) => {
        const match = jobIds.has(element.dataset.experienceId ?? "");
        element.dataset.highlight = match ? "match" : "dim";
        if (match && element.dataset.experienceName) jobs.push(element.dataset.experienceName);
      });
      document.querySelectorAll<HTMLElement>("[data-project-id]").forEach((element) => {
        const match = projectIds.has(element.dataset.projectId ?? "");
        element.dataset.highlight = match ? "match" : "dim";
        if (match && element.dataset.projectName) projects.push(element.dataset.projectName);
      });
      document.documentElement.dataset.highlighting = "true";
      setSummary(describeUse(button.dataset.skillName ?? button.textContent?.trim() ?? "", jobs, projects));
    };

    const buttonOf = (target: EventTarget | null) =>
      target instanceof Element ? target.closest<HTMLElement>("[data-skill-button]") : null;

    const onOver = (event: MouseEvent) => {
      const button = buttonOf(event.target);
      if (button && !pinned) show(button);
    };
    const onOut = (event: MouseEvent) => {
      const button = buttonOf(event.target);
      if (!button || pinned || button.contains(event.relatedTarget as Node | null)) return;
      if (document.activeElement !== button) clear();
    };
    const onFocusIn = (event: FocusEvent) => {
      const button = buttonOf(event.target);
      if (button && !pinned) show(button);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (buttonOf(event.target) && !pinned && !buttonOf(event.relatedTarget)) clear();
    };
    const onClick = (event: MouseEvent) => {
      const button = buttonOf(event.target);
      if (!button) {
        if (pinned || shown) {
          pinned = null;
          clear();
        }
        return;
      }
      // A skill with a website is a link: clicking it opens the site, it doesn't pin.
      if (button.tagName === "A") return;
      if (pinned === button) {
        pinned = null;
        clear();
      } else {
        pinned = button;
        show(button);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && shown) {
        pinned = null;
        clear();
      }
    };

    document.addEventListener("mouseover", onOver);
    document.addEventListener("mouseout", onOut);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    // Marks the page as interactive here (used by tests to know listeners are attached).
    if (line.current) line.current.dataset.ready = "true";
    return () => {
      document.removeEventListener("mouseover", onOver);
      document.removeEventListener("mouseout", onOut);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
      clear();
    };
  }, []);

  return (
    <p ref={line} data-skill-summary="" aria-live="polite" className="mt-6 min-h-6 text-base text-ink-2">
      {summary}
    </p>
  );
}

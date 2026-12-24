# Phase 4: Animations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The animations from the brief: the home opening check sequence, the bug game with the magnifier, the timeline line, skill highlighting, the project-to-page morph, the SauceDemo squares, the contact confirmation and the theme spread. All of them must be smooth, must respect reduced motion, and must load only where they're used.

**Architecture:**
- Interface animation uses Motion (`motion/react`, the free package) in small client components.
- The bug particles are a plain `<canvas>` with its own `requestAnimationFrame` loop. The magnifier position is kept in a ref, never in React state.
- Page morphs and the theme spread use the browser's View Transitions: React's `<ViewTransition>` and `document.startViewTransition`.
- Heavy client code (the bug game) is loaded with `next/dynamic`, only on the home page.

**Spec:** the brief's "Animations" and "Smoothness rules" sections; `plan.md` section 4.

## Global Constraints

- Animate only `transform` and `opacity` (and canvas drawing). No layout shift. Target 60 fps on a mid-range phone.
- `prefers-reduced-motion: reduce` gives a still version: no moving particles, no magnifier, the normal cursor, and everything in its final state.
- Nothing blocks reading or clicking. Decorative layers are `aria-hidden` with `pointer-events: none`, except the bug game's own clicks on empty space.
- Particles pause when the opening is off screen or the tab is hidden.
- No typing effects, no scroll hijacking, no fade-in on every section.

## Decisions

- **The bug game:** about 25 bugs on desktop and 10 on phones. Clicking or tapping any bug marks it found; the counter reads "n of 5 bugs found", and the fifth shows a short message. Bugs stay out of padded zones around the name, role, intro and buttons.
- **Skills:** the skill name is a button that highlights where it was used (hover, focus or tap), and a small icon next to it links to the tool's website. Tapping a link would leave the page, so the two jobs are split.
- **Experience:** the line grows with scroll. Each job's marker fills and shows a check as the line passes it. The text is never hidden or dimmed.
- **Tests section animation:** moves to Phase 5, which builds the Tests section with real results.

## Tasks

1. **Home opening.**
   - Corner brackets snap onto the role, name, intro and buttons in turn, each gets `[✓]`, then they fade. About 2 seconds, and only on the first visit (remembered in localStorage).
   - Tests: the outlines appear and finish on a first visit; they never appear on a repeat visit or with reduced motion; the buttons stay clickable during the sequence.
2. **Bug game and magnifier.**
   - A canvas behind the opening, started after the sequence; the counter; the message when all are found.
   - With a mouse, the cursor becomes a magnifier in empty space, and bugs under it are enlarged and clear. The normal cursor returns over text, links and buttons.
   - Paused off screen or in a hidden tab. Reduced motion gives still bugs and no magnifier.
   - Tests:
     - find bugs by reading the canvas pixels (black-box) with reduced motion and click them: the counter goes up, and the fifth shows the message
     - the cursor is `none` over empty space and normal over the buttons
     - the canvas is hidden from screen readers
     - the phone gets fewer bugs and no magnifier
3. **Experience timeline.**
   - A scroll-linked line (Motion `useScroll`); markers get `data-reached` as the line passes.
   - Tests: the line grows while scrolling; markers are reached in order; the text is visible with reduced motion.
4. **Skill highlighting.**
   - Hover, focus or tap a skill: related jobs and projects are marked, the rest dimmed, and a summary line names where the skill was used (announced politely). Escape or tapping elsewhere clears it.
   - Tests: Playwright highlights PixaTeq and two projects and dims the rest; keyboard focus does the same; the website icon links to the tool.
5. **Project morph, SauceDemo squares, contact check, theme spread.**
   - `<ViewTransition name="project-…">` on the project titles in the list and on the project page.
   - The squares fill one by one when scrolled into view (all filled at once with reduced motion), still captioned as an illustration.
   - The contact success check draws in.
   - The theme switch spreads in a circle from the button through `startViewTransition`, and switches instantly without it.
   - Tests: the squares finish filled; the view-transition names match on both pages; the theme still toggles and persists.
6. **Performance and the PR.**
   - Check that the bug game is code-split and absent from other pages; one Lighthouse run on the home page.
   - Full suite, README and plan updates, then the PR.

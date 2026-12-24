# Phase 4b: Creative pass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Option A from the research. The bug hunt covers the whole page, a 3D blueprint hero (with bugs to catch on it), a coverage bar, About text that fills in as you scroll, a wipe between pages and tilting cards. All of it stays smooth, accessible, and still with reduced motion.

**Spec:** the research summary and option A agreed on 24 Dec 2026, plus the brief's animation and smoothness rules. The prototype is commit `de762f2`.

## Constraints

- Animate `transform` and `opacity` only (and canvas/WebGL). No scroll hijacking, no blocking loader, no fade-in on every section.
- Reduced motion gives a still version. Decorative layers are hidden from screen readers and never cover text or controls.
- three.js loads on wide screens with a mouse only, when the browser is idle. Lighthouse stays at 90 or more on mobile.
- The magnifier is small: about 55 px across.

## Tasks

1. **Page-wide bug hunt (finish the prototype).**
   - Smaller lens. Remove the old opening-only game.
   - Tests:
     - bugs appear in several sections, and never under text
     - the counter is fixed, shows the total and counts clicks
     - finding them all shows the message
     - found bugs stay found after a reload
     - the lens is about 55 px and off over text, even after scrolling
     - phone: fewer bugs, tap to find
     - reduced motion: still bugs
2. **3D hero.**
   - Three bugs crawl on the wireframe window. Clicking one marks it and adds to the same counter.
   - Phones and narrow screens get a still SVG drawing; reduced motion draws one still frame.
   - Tests: the scene loads only on a wide screen with a mouse; the still drawing shows on phones; catching a bug on the window counts.
3. **Coverage bar.**
   - Tests: the bar grows from 0 to 100% while scrolling, and the label matches.
4. **About text fills in word by word as you scroll.**
   - Uses CSS scroll-driven animation (`animation-timeline: view()`), with the plain text kept for browsers without it and for reduced motion.
   - Tests: halfway through, some words are still faint; at the end, all are full; with reduced motion, all are full at once.
5. **Wipe between pages.** A `<ViewTransition>` around the page content with a wipe class.
   - Tests: navigating starts a view transition (Chromium); reduced motion has no transition.
6. **Tilting cards.** The featured project panel and the certification cards tilt toward the mouse (transform only); no tilt on touch or with reduced motion.
   - Tests: hovering changes the transform; reduced motion leaves it flat.
7. **Wrap-up:** README, plan, a Lighthouse check, the full suite, then the PR.

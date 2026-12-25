"use client";

import { animate } from "motion";
import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import BlueprintScene from "@/components/home/BlueprintScene";
import { makeBug, type BugModel } from "./bug-model";
import { Page, part, place, reducedMotion, Runner, shift, useResults, visible, type Check, type Phase, type SiteText } from "./shared";

// Infested: six 3D beetles walk in and each damages one thing. They dodge the mouse a
// little. Catch one and what it was holding springs back, which turns its check green.
// "Fix everything" sends in a test runner: a second cursor that hunts them down by itself.

const px = (value: number) => `${Math.round(value)} px`;
const theWord = (root: HTMLElement) => {
  const words = [...root.querySelectorAll<HTMLElement>('[data-part^="word"]')];
  return words.find((word) => word.textContent === "catch") ?? words[Math.floor(words.length / 2)] ?? null;
};
const lastLetter = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[data-part^="letter"]')].at(-1) ?? null;

const checks: Check[] = [
  {
    id: "menu",
    label: "Menu links are level",
    measure: (root) => {
      const link = part(root, "menu-2");
      if (!visible(link)) return null;
      const { deg } = shift(link);
      return { ok: Math.abs(deg) < 0.5, got: `${Math.round(deg)}° off` };
    },
  },
  {
    id: "role",
    label: "Job title reads left to right",
    measure: (root) => {
      const role = part(root, "role");
      if (!visible(role)) return null;
      const across = new DOMMatrix(getComputedStyle(role).transform === "none" ? "" : getComputedStyle(role).transform).a;
      return { ok: across > 0.99, got: "backwards" };
    },
  },
  {
    id: "letter",
    label: "Every letter is in line",
    measure: (root) => {
      const letter = lastLetter(root);
      if (!visible(letter)) return null;
      const { distance } = shift(letter);
      return { ok: distance < 0.8, got: `${px(distance)} off` };
    },
  },
  {
    id: "word",
    label: "No word is missing",
    measure: (root) => {
      const word = theWord(root);
      if (!visible(word)) return null;
      const { distance } = shift(word);
      return { ok: distance < 0.8, got: `“${word.textContent}” stolen` };
    },
  },
  {
    id: "button",
    label: "Buttons don't overlap",
    measure: (root) => {
      const one = part(root, "button-0");
      const two = part(root, "button-1");
      if (!visible(one) || !visible(two)) return null;
      const moved = shift(one);
      const overlap = place(root, one).x + one.offsetWidth + moved.x - place(root, two).x;
      const stacked = place(root, two).y > place(root, one).y + 10;
      return { ok: stacked ? moved.distance < 0.8 : overlap <= -11 && Math.abs(moved.deg) < 0.5, got: overlap > 0 ? `${px(overlap)} overlap` : `${px(moved.distance)} off` };
    },
  },
  {
    id: "window",
    label: "The 3D window is steady",
    measure: (root) => {
      const frame = part(root, "window");
      if (!visible(frame)) return null;
      const { deg } = shift(frame);
      return { ok: Math.abs(deg) < 0.5, got: `${Math.abs(Math.round(deg))}° tilt` };
    },
  },
];

type Point = { x: number; y: number };
type Victim = {
  id: string;
  element: HTMLElement;
  origin: string;
  /** A smaller bug for small text, so it doesn't hide what it breaks. */
  small?: boolean;
  /** The damage: `amount` is 0 (fine) to 1 (broken), and may overshoot as it springs back. */
  pose: (amount: number, time: number) => string;
  /** Where the bug works, and which way it faces (radians, 0 is up). */
  spot: (time: number, side: number) => Point & { heading: number };
};
type Bug = {
  model: BugModel;
  victim: Victim;
  at: Point;
  heading: number;
  phase: number;
  state: "waiting" | "coming" | "working" | "caught" | "gone";
  side: number;
  dodges: number;
  dodgedAt: number;
  damage: number;
  spring: { stop: () => void } | null;
  caught: { start: number; from: Point; heading: number; to: Point } | null;
};

const turn = (point: Point, angle: number): Point => ({ x: point.x * Math.cos(angle) - point.y * Math.sin(angle), y: point.x * Math.sin(angle) + point.y * Math.cos(angle) });
const HALF = Math.PI / 2;

function findVictims(stage: HTMLElement, bugAt: (id: string) => Point | null): Victim[] {
  const home = (element: HTMLElement) => place(stage, element);
  const list: (Victim | null)[] = [];
  const menu = part(stage, "menu-2");
  if (visible(menu)) {
    const angle = (time: number) => ((33 + 4 * Math.sin(time * 5)) * Math.PI) / 180;
    list.push({
      id: "menu",
      element: menu,
      small: true,
      origin: "4px 50%",
      pose: (amount, time) => `rotate(${amount * angle(time)}rad)`,
      spot: (time, side) => {
        const box = home(menu);
        const end = turn({ x: box.width + 30, y: side * 12 }, angle(time));
        return { x: box.x + 4 + end.x, y: box.y + box.height / 2 + end.y, heading: angle(time) - HALF };
      },
    });
  }
  const role = part(stage, "role");
  if (visible(role)) {
    list.push({
      id: "role",
      element: role,
      small: true,
      origin: "50% 50%",
      pose: (amount) => `scaleX(${1 - 2 * amount})`,
      spot: (time, side) => {
        const box = home(role);
        return { x: box.x + (side > 0 ? box.width + 38 : -38) + Math.sin(time * 7) * 2, y: box.y + box.height / 2, heading: side > 0 ? -HALF : HALF };
      },
    });
  }
  const letter = lastLetter(stage);
  if (visible(letter)) {
    list.push({
      id: "letter",
      element: letter,
      origin: "20% 80%",
      pose: (amount, time) => `translate(${amount * 26}px, ${amount * (34 + 3 * Math.sin(time * 6))}px) rotate(${amount * 21}deg)`,
      spot: (time, side) => {
        const box = home(letter);
        return { x: box.x + box.width + (side > 0 ? 34 : 6), y: box.y + box.height * (side > 0 ? 0.86 : 1.12) + 3 * Math.sin(time * 6), heading: side > 0 ? 2.4 : 2.9 };
      },
    });
  }
  const word = theWord(stage);
  if (visible(word)) {
    list.push({
      id: "word",
      element: word,
      origin: "50% 50%",
      // Dragged along behind the thief, wherever it goes.
      pose: (amount) => {
        const bug = bugAt("word");
        if (!bug) return "none";
        const box = home(word);
        return `translate(${amount * (bug.x - box.x - box.width / 2)}px, ${amount * (bug.y - box.y - box.height / 2)}px) rotate(${amount * -7}deg)`;
      },
      spot: (time) => {
        const buttons = home(part(stage, "buttons")!);
        const reach = Math.min(170, stage.offsetWidth * 0.2);
        const angle = time * 0.55;
        const phone = stage.offsetWidth < 768;
        const x = phone ? stage.offsetWidth * 0.5 : Math.min(buttons.x + buttons.width + 60 + reach, stage.offsetWidth * 0.52);
        const y = phone ? buttons.y + buttons.height + 62 : buttons.y + 28;
        return { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * (phone ? 22 : 36), heading: Number.NaN };
      },
    });
  }
  const button = part(stage, "button-0");
  if (visible(button)) {
    list.push({
      id: "button",
      element: button,
      origin: "0% 100%",
      pose: (amount, time) => `translate(${amount * (38 + 3 * Math.sin(time * 8))}px, ${amount * 4}px) rotate(${amount * -6}deg)`,
      spot: (time, side) => {
        const box = home(button);
        return { x: box.x + 4 + 3 * Math.sin(time * 8), y: box.y + box.height * (side > 0 ? 0.55 : 0.95), heading: HALF - 0.1 };
      },
    });
  }
  const frame = part(stage, "window");
  if (visible(frame)) {
    list.push({
      id: "window",
      element: frame,
      origin: "50% 60%",
      pose: (amount, time) => {
        // Mostly tilted, with a short electrical twitch now and then.
        const twitch = Math.sin(time * 2.1) > 0.93 ? (Math.sin(time * 90) > 0 ? 1 : -1) : 0;
        return `translate(${amount * twitch * 5}px, ${amount * 10}px) rotate(${amount * (-13 + twitch)}deg)`;
      },
      spot: (time, side) => {
        const box = home(frame);
        return { x: box.x + box.width * (side > 0 ? 0.3 : 0.66), y: box.y + box.height * 0.36 + Math.sin(time * 3) * 3, heading: side > 0 ? 0.7 : -0.9 };
      },
    });
  }
  return list.filter((victim): victim is Victim => victim !== null);
}

function createInfestation(stage: HTMLElement, onChange: () => void) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.className = "proto-canvas";
  renderer.domElement.setAttribute("aria-hidden", "true");
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  // At this distance one unit at z = 0 is exactly one pixel, so bugs line up with the page.
  const camera = new THREE.PerspectiveCamera(30, 1, 10, 6000);
  scene.add(new THREE.HemisphereLight("#ffffff", "#8fb4dc", 1.5));
  const sun = new THREE.DirectionalLight("#ffffff", 3.4);
  sun.position.set(-300, 420, 520);
  scene.add(sun);
  const rim = new THREE.DirectionalLight("#5ab0ff", 1.6);
  rim.position.set(420, -260, 200);
  scene.add(rim);

  const bugs: Bug[] = [];
  const victims = findVictims(stage, (id) => {
    const bug = bugs.find((item) => item.victim.id === id);
    return bug ? { x: bug.at.x - Math.sin(bug.heading) * 62, y: bug.at.y + Math.cos(bug.heading) * 62 } : null;
  });
  const marks = new Map<string, HTMLElement>();
  let width = 0;
  let height = 0;
  let size = 1;
  let frame = 0;
  let last = performance.now();
  let clock = 0;
  let begun = -1;
  let marked = false;
  const mouse = { x: -9999, y: -9999 };

  const resize = () => {
    width = stage.offsetWidth;
    height = stage.offsetHeight;
    size = width < 768 ? 0.82 : 1.12;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.updateProjectionMatrix();
  };
  const recolor = () => bugs.forEach((bug) => bug.model.recolor(document.documentElement.dataset.theme === "dark"));

  const spring = (bug: Bug, to: number) => {
    bug.spring?.stop();
    bug.spring = animate(bug.damage, to, { type: "spring", duration: to ? 0.55 : 0.6, bounce: 0.3, onUpdate: (value) => (bug.damage = value), onComplete: () => (bug.damage = to) });
  };
  const populate = () => {
    for (const bug of bugs) {
      bug.spring?.stop();
      scene.remove(bug.model.group);
      bug.model.dispose();
    }
    bugs.length = 0;
    victims.forEach((victim, index) => {
      const model = makeBug();
      const fromRight = index % 2 === 0;
      const at = { x: fromRight ? width + 80 : -80, y: height * (0.25 + 0.11 * index) };
      model.group.visible = false;
      scene.add(model.group);
      bugs.push({ model, victim, at, heading: fromRight ? -HALF : HALF, phase: index, state: "waiting", side: 1, dodges: 0, dodgedAt: -9, damage: 0, spring: null, caught: null });
    });
    recolor();
  };

  const target = (id: string): Point => {
    const row = stage.querySelector<HTMLElement>(`.proto-runner [data-check="${id}"]`) ?? stage.querySelector<HTMLElement>(".proto-run");
    const box = row!.getBoundingClientRect();
    const own = stage.getBoundingClientRect();
    return { x: box.left - own.left + 12, y: box.top - own.top + box.height / 2 };
  };
  const capture = (bug: Bug, instant = false) => {
    if (bug.state === "caught" || bug.state === "gone") return;
    if (instant) {
      bug.spring?.stop();
      bug.damage = 0;
      bug.state = "gone";
      bug.model.group.visible = false;
    } else {
      bug.caught = { start: clock, from: { ...bug.at }, heading: bug.heading, to: target(bug.victim.id) };
      bug.state = "caught";
      spring(bug, 0);
    }
    onChange();
  };

  const step = (bug: Bug, seconds: number) => {
    const { group } = bug.model;
    const own = size * (bug.victim.small ? 0.68 : 1);
    if (bug.state === "caught" && bug.caught) {
      // Thrown up towards the viewer, over on its back, then away to its line in the list.
      const progress = Math.min(1, (clock - bug.caught.start) / 0.72);
      const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
      bug.at = { x: bug.caught.from.x + (bug.caught.to.x - bug.caught.from.x) * eased, y: bug.caught.from.y + (bug.caught.to.y - bug.caught.from.y) * eased };
      group.position.set(bug.at.x - width / 2, height / 2 - bug.at.y, 40 + Math.sin(progress * Math.PI) * 340);
      group.rotation.set(progress * Math.PI * 3, progress * 1.6, -bug.caught.heading);
      group.scale.setScalar(own * (1 - 0.82 * eased));
      group.getObjectByName("shadow")!.visible = false;
      bug.model.walk(clock * 40, 0.5);
      if (progress >= 1) {
        bug.state = "gone";
        group.visible = false;
        onChange();
      }
      return;
    }
    if (bug.state === "gone" || bug.state === "waiting") return;
    group.visible = true;
    const spot = bug.victim.spot(clock, bug.side);
    const dx = spot.x - bug.at.x;
    const dy = spot.y - bug.at.y;
    const distance = Math.hypot(dx, dy);
    const top = bug.state === "coming" ? 620 : bug.victim.id === "word" ? 130 : 520;
    const travel = Math.min(distance, Math.min(top, distance * 9) * seconds);
    if (distance > 0.01) {
      bug.at.x += (dx / distance) * travel;
      bug.at.y += (dy / distance) * travel;
    }
    const wanted = distance > 9 || Number.isNaN(spot.heading) ? Math.atan2(dx, -dy) : spot.heading;
    const difference = Math.atan2(Math.sin(wanted - bug.heading), Math.cos(wanted - bug.heading));
    bug.heading += difference * Math.min(1, seconds * 11);
    bug.phase += travel * 0.13 + (bug.state === "working" ? seconds * 9 : 0);
    if (bug.state === "coming" && distance < 8) {
      bug.state = "working";
      spring(bug, 1);
      onChange();
    }
    // It notices the mouse and scuttles to its other side, twice at most.
    if (bug.state === "working" && bug.dodges < 2 && clock - bug.dodgedAt > 0.9 && Math.hypot(mouse.x - bug.at.x, mouse.y - bug.at.y) < 62) {
      bug.side *= -1;
      bug.dodges += 1;
      bug.dodgedAt = clock;
    }
    bug.model.walk(bug.phase, distance > 9 ? 0.42 : 0.24);
    group.position.set(bug.at.x - width / 2, height / 2 - bug.at.y, 2);
    group.rotation.set(0.16 + Math.sin(bug.phase * 0.5) * 0.04, Math.sin(bug.phase) * 0.07 + difference * 0.35, -bug.heading);
    group.scale.setScalar(own);
  };

  const outline = () => {
    const own = stage.getBoundingClientRect();
    for (const bug of bugs) {
      const mark = marks.get(bug.victim.id);
      if (!mark) continue;
      const on = marked && bug.damage > 0.25 && bug.state !== "caught" && bug.state !== "gone";
      mark.style.opacity = on ? "1" : "0";
      if (!on) continue;
      const box = bug.victim.element.getBoundingClientRect();
      // The 3D drawing fills only the middle of its box.
      const [edgeX, edgeY] = bug.victim.id === "window" ? [-box.width * 0.13, -box.height * 0.2] : [6, 5];
      mark.style.transform = `translate(${box.left - own.left - edgeX}px, ${box.top - own.top - edgeY}px)`;
      mark.style.width = `${box.width + edgeX * 2}px`;
      mark.style.height = `${box.height + edgeY * 2}px`;
    }
  };
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const seconds = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += seconds;
    if (begun >= 0) {
      bugs.forEach((bug, index) => {
        if (bug.state === "waiting" && clock - begun > 0.9 + index * 0.17) bug.state = "coming";
        step(bug, seconds);
        const { element, pose, origin } = bug.victim;
        element.style.transformOrigin = origin;
        element.style.transform = Math.abs(bug.damage) < 0.0005 ? "" : pose(bug.damage, clock);
      });
    }
    outline();
    renderer.render(scene, camera);
  };

  const nearest = (event: { clientX: number; clientY: number }, reach: number) => {
    const own = stage.getBoundingClientRect();
    const at = { x: event.clientX - own.left, y: event.clientY - own.top };
    let best: Bug | null = null;
    let close = reach;
    for (const bug of bugs) {
      if (bug.state !== "working" && bug.state !== "coming") continue;
      const distance = Math.hypot(bug.at.x - at.x, bug.at.y - at.y);
      if (distance < close) {
        best = bug;
        close = distance;
      }
    }
    return best;
  };
  const inPanel = (event: Event) => !!(event.target as Element).closest(".proto-runner");
  const onMove = (event: PointerEvent) => {
    const own = stage.getBoundingClientRect();
    mouse.x = event.pointerType === "mouse" ? event.clientX - own.left : -9999;
    mouse.y = event.clientY - own.top;
    stage.toggleAttribute("data-on-bug", !inPanel(event) && !!nearest(event, 44));
  };
  let took = false;
  const onDown = (event: PointerEvent) => {
    took = false;
    if (inPanel(event)) return;
    const bug = nearest(event, 48);
    if (!bug) return;
    took = true;
    capture(bug);
  };
  // Catching a bug that sits on a link must not open the link.
  const onClick = (event: MouseEvent) => {
    if (took) event.preventDefault();
    took = false;
  };
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("click", onClick, true);
  const resizer = new ResizeObserver(resize);
  resizer.observe(stage);
  const theme = new MutationObserver(recolor);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  resize();
  populate();
  frame = requestAnimationFrame(tick);

  return {
    start() {
      populate();
      marked = false;
      begun = clock;
    },
    mark(on: boolean) {
      marked = on;
      for (const victim of victims) {
        const element = stage.querySelector<HTMLElement>(`[data-mark="${victim.id}"]`);
        if (element) marks.set(victim.id, element);
      }
    },
    catch(id: string) {
      const bug = bugs.find((item) => item.victim.id === id);
      if (bug) capture(bug);
    },
    catchAll() {
      bugs.forEach((bug) => capture(bug, true));
    },
    next() {
      return bugs.find((bug) => bug.state === "working" || bug.state === "coming" || bug.state === "waiting") ?? null;
    },
    remaining: () => bugs.filter((bug) => bug.state !== "gone").length,
    destroy() {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      theme.disconnect();
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("click", onClick, true);
      bugs.forEach((bug) => {
        bug.spring?.stop();
        bug.model.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

type Infestation = NonNullable<ReturnType<typeof createInfestation>>;

export default function Infested({ site }: { site: SiteText }) {
  const stage = useRef<HTMLElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const world = useRef<Infestation | null>(null);
  const hunt = useRef(0);
  const [shown, setShown] = useState(0);
  const [hunting, setHunting] = useState(false);
  const [bugsLeft, setBugsLeft] = useState(1);
  const results = useResults(stage, checks, true);

  const reported = checks.filter((check) => results[check.id]);
  const allOk = reported.length > 0 && reported.every((check) => results[check.id].ok);
  const done = bugsLeft === 0 && allOk;
  const phase: Phase = done ? "fixed" : shown === 0 ? "idle" : shown < reported.length ? "running" : hunting ? "fixing" : "tested";

  useEffect(() => {
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (cancelled || !stage.current) return;
      if (reducedMotion()) {
        setBugsLeft(0);
        return;
      }
      world.current = createInfestation(stage.current, () => setBugsLeft(world.current?.remaining() ?? 0));
      world.current?.start();
      if (!world.current) setBugsLeft(0);
    });
    return () => {
      cancelled = true;
      hunt.current += 1;
      world.current?.destroy();
      world.current = null;
    };
  }, []);

  useEffect(() => {
    if (shown === 0 || shown >= checks.length) return;
    const timer = window.setTimeout(() => {
      setShown((value) => value + 1);
      world.current?.mark(true);
    }, 110);
    return () => window.clearTimeout(timer);
  }, [shown]);

  const clear = useCallback(() => {
    hunt.current += 1;
    world.current?.catchAll();
    setShown(checks.length);
    setHunting(false);
  }, []);

  // Someone who only scrolls leaves a repaired page behind.
  useEffect(() => {
    if (done) return;
    const onScroll = () => {
      if (window.scrollY > window.innerHeight * 0.55) clear();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [done, clear]);

  /** The test runner: a cursor that goes from bug to bug and clicks each one. */
  const runHunt = async () => {
    const mine = ++hunt.current;
    const element = cursor.current;
    const button = stage.current?.querySelector(".proto-run")?.getBoundingClientRect();
    const own = stage.current?.getBoundingClientRect();
    if (!element || !button || !own) return;
    setHunting(true);
    let at = { x: button.left - own.left + button.width / 2, y: button.top - own.top + button.height / 2 };
    element.dataset.on = "yes";
    const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
    for (let bug = world.current?.next(); bug && hunt.current === mine; bug = world.current?.next()) {
      const prey = bug;
      const from = at;
      await animate(0, 1, {
        duration: 0.44,
        ease: [0.77, 0, 0.175, 1],
        onUpdate: (value) => {
          at = { x: from.x + (prey.at.x - from.x) * value, y: from.y + (prey.at.y - from.y) * value - Math.sin(value * Math.PI) * 34 };
          element.style.transform = `translate(${at.x}px, ${at.y}px)`;
        },
      });
      if (hunt.current !== mine) break;
      element.dataset.press = "yes";
      world.current?.catch(prey.victim.id);
      await wait(150);
      delete element.dataset.press;
    }
    delete element.dataset.on;
    if (hunt.current === mine) setHunting(false);
  };

  const press = () => {
    if (phase === "idle") {
      setShown(1);
      world.current?.mark(true);
    } else if (phase === "tested") void runHunt();
    else if (phase === "fixing") clear();
    else if (phase === "fixed" && !reducedMotion()) {
      setShown(0);
      setBugsLeft(1);
      world.current?.start();
    }
  };

  return (
    <section ref={stage} aria-label="Opening" className="proto-stage proto-infested border-b border-ink/25">
      <Runner
        phase={phase}
        checks={reported.length ? reported : checks}
        results={results}
        shown={done ? checks.length : shown}
        onPress={press}
        onSkip={clear}
        onFixOne={(id) => world.current?.catch(id)}
        hint="Or catch the bugs yourself."
        className="proto-card"
      />
      <Page site={site} />
      <div data-part="window" className="proto-scene">
        <BlueprintScene />
      </div>
      {checks.map((check) => (
        <div key={check.id} data-mark={check.id} className="proto-broken" aria-hidden="true" />
      ))}
      <div ref={cursor} className="proto-cursor" aria-hidden="true">
        <span className="proto-cursor-ring" />
        <svg viewBox="0 0 24 28" width="24" height="28">
          <path d="M2 1.5v21l5.6-5.2 3.6 8.2 4.2-1.9-3.6-8h7.7z" fill="var(--accent)" stroke="var(--paper)" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
        <span className="proto-cursor-name">Test runner</span>
      </div>
    </section>
  );
}

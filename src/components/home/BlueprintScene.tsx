"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

// The 3D hero: a wireframe "system under test", a browser window drawn in blueprint
// lines with a test checklist on its screen, floating over a faint grid. It turns
// slowly and tilts toward the pointer. Three bugs crawl on its screen; clicking one
// catches it and adds to the page-wide counter. Desktop only (loaded after the page is ready),
// paused off screen or in a hidden tab, drawn once (still) with reduced motion.

function lines(points: number[][], material: THREE.LineBasicMaterial) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.LineSegments(geometry, material);
}

function rectangle(x: number, y: number, w: number, h: number, z: number) {
  return [
    [x, y, z], [x + w, y, z],
    [x + w, y, z], [x + w, y - h, z],
    [x + w, y - h, z], [x, y - h, z],
    [x, y - h, z], [x, y, z],
  ];
}

function circle(cx: number, cy: number, r: number, z: number, steps = 18) {
  const points: number[][] = [];
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    const b = ((i + 1) / steps) * Math.PI * 2;
    points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z], [cx + Math.cos(b) * r, cy + Math.sin(b) * r, z]);
  }
  return points;
}

/** A bug drawn on a small 2D canvas, used as a sprite texture. */
function bugTexture(color: string) {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  context.translate(size / 2, size / 2);
  context.scale(2.4, 2.4);
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth = 1.5;
  context.lineCap = "round";
  context.beginPath();
  context.ellipse(0, 2, 4.2, 5.6, 0, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.arc(0, -5.6, 2.3, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  for (const side of [-1, 1]) {
    context.moveTo(side * 3.8, -1);
    context.lineTo(side * 7.4, -3.4);
    context.moveTo(side * 4.2, 2);
    context.lineTo(side * 8, 2);
    context.moveTo(side * 3.8, 5);
    context.lineTo(side * 7, 8);
  }
  context.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const FOUND_KEY = "hf-bugs3d";
const BUG_COUNT = 3;

/** Tells the page-wide counter about the bugs on the 3D window. */
function announce(found: number) {
  (window as unknown as { hfExtraBugs: { total: number; found: number } }).hfExtraBugs = { total: BUG_COUNT, found };
  window.dispatchEvent(new Event("hf:extra-bugs"));
}

export default function BlueprintScene() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const style = getComputedStyle(document.documentElement);
    const accent = () => new THREE.Color(style.getPropertyValue("--accent").trim() || "#0068c9");
    const ink = () => new THREE.Color(style.getPropertyValue("--muted").trim() || "#566174");

    // Some browsers have WebGL turned off or unavailable. The 3D window is decoration, so
    // it is simply left out rather than letting the error take down the page.
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    element.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0.6, 9);

    const strong = new THREE.LineBasicMaterial({ color: accent() });
    const soft = new THREE.LineBasicMaterial({ color: accent(), transparent: true, opacity: 0.45 });
    const faint = new THREE.LineBasicMaterial({ color: ink(), transparent: true, opacity: 0.18 });

    const device = new THREE.Group();
    // Window frame with depth, toolbar, three dots, an address bar.
    const w = 3.6;
    const h = 2.4;
    const x0 = -w / 2;
    const y0 = h / 2;
    for (const z of [0.08, -0.08]) device.add(lines(rectangle(x0, y0, w, h, z), z > 0 ? strong : soft));
    device.add(lines([[x0, y0, 0.08], [x0, y0, -0.08], [x0 + w, y0, 0.08], [x0 + w, y0, -0.08], [x0 + w, y0 - h, 0.08], [x0 + w, y0 - h, -0.08], [x0, y0 - h, 0.08], [x0, y0 - h, -0.08]], soft));
    device.add(lines([[x0, y0 - 0.32, 0.08], [x0 + w, y0 - 0.32, 0.08]], strong));
    for (const i of [0, 1, 2]) device.add(lines(circle(x0 + 0.2 + i * 0.18, y0 - 0.16, 0.055, 0.08), strong));
    device.add(lines(rectangle(x0 + 0.85, y0 - 0.07, 1.9, 0.18, 0.08), soft));
    // A test checklist on the screen: boxes with ticks and lines of text.
    for (let row = 0; row < 4; row += 1) {
      const y = y0 - 0.62 - row * 0.4;
      device.add(lines(rectangle(x0 + 0.3, y + 0.1, 0.2, 0.2, 0.1), strong));
      device.add(lines([[x0 + 0.34, y, 0.1], [x0 + 0.39, y - 0.05, 0.1], [x0 + 0.39, y - 0.05, 0.1], [x0 + 0.47, y + 0.06, 0.1]], strong));
      device.add(lines([[x0 + 0.65, y, 0.1], [x0 + 0.65 + 1.4 - row * 0.2, y, 0.1]], soft));
    }
    // A results panel on the right.
    device.add(lines(rectangle(x0 + 2.45, y0 - 0.55, 0.9, 1.55, 0.12), soft));
    for (let bar = 0; bar < 4; bar += 1) {
      const bx = x0 + 2.58 + bar * 0.2;
      const bh = 0.35 + ((bar * 37) % 5) * 0.15;
      device.add(lines(rectangle(bx, y0 - 1.95 + bh, 0.12, bh, 0.14), strong));
    }
    scene.add(device);

    // Three bugs crawl on the screen of the window. Clicking one catches it.
    const style2 = getComputedStyle(document.documentElement);
    const inkTexture = bugTexture(style2.getPropertyValue("--ink").trim() || "#0a1220");
    const foundTexture = bugTexture(style2.getPropertyValue("--accent").trim() || "#0068c9");
    const saved = (() => {
      try {
        return new Set<number>(JSON.parse(sessionStorage.getItem(FOUND_KEY) ?? "[]"));
      } catch {
        return new Set<number>();
      }
    })();
    const bounds = { left: x0 + 0.3, right: x0 + w - 0.3, top: y0 - 0.5, bottom: y0 - h + 0.25 };
    const bugs = Array.from({ length: BUG_COUNT }, (_, index) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: saved.has(index) ? foundTexture : inkTexture, transparent: true }));
      sprite.scale.set(0.26, 0.26, 1);
      sprite.position.set(bounds.left + (index + 0.5) * ((bounds.right - bounds.left) / BUG_COUNT), bounds.bottom + 0.4 + index * 0.45, 0.16);
      device.add(sprite);
      const angle = index * 2.1 + 0.4;
      return { sprite, found: saved.has(index), vx: Math.cos(angle) * 0.25, vy: Math.sin(angle) * 0.25 };
    });
    announce(saved.size);

    // A faint floor grid under it.
    const grid = new THREE.GridHelper(12, 24, faint.color, faint.color);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.14;
    grid.position.y = -1.9;
    scene.add(grid);

    const resize = () => {
      const { width, height } = element.getBoundingClientRect();
      renderer.setSize(width, height, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    };
    resize();

    const target = { x: 0, y: 0 };
    const onPointer = (event: PointerEvent) => {
      target.x = (event.clientX / window.innerWidth - 0.5) * 0.5;
      target.y = (event.clientY / window.innerHeight - 0.5) * 0.3;
    };
    let frame = 0;
    let visible = true;
    let lastTime = performance.now();
    let lastPublish = 0;
    const projected = new THREE.Vector3();
    // Where the uncaught bugs are on screen, relative to the scene (read by automated checks).
    const publish = () => {
      const box = element.getBoundingClientRect();
      const points = bugs
        .filter((bug) => !bug.found)
        .map((bug) => {
          bug.sprite.getWorldPosition(projected).project(camera);
          return { x: Math.round(((projected.x + 1) / 2) * box.width), y: Math.round(((1 - projected.y) / 2) * box.height) };
        });
      element.dataset.bugScreen = JSON.stringify(points);
    };
    const crawl = (seconds: number) => {
      for (const bug of bugs) {
        if (bug.found) continue;
        const p = bug.sprite.position;
        p.x += bug.vx * seconds;
        p.y += bug.vy * seconds;
        if (p.x < bounds.left || p.x > bounds.right) bug.vx *= -1;
        if (p.y < bounds.bottom || p.y > bounds.top) bug.vy *= -1;
        bug.sprite.material.rotation = Math.atan2(bug.vy, bug.vx) - Math.PI / 2;
      }
    };
    const render = (time: number) => {
      crawl(Math.min((time - lastTime) / 1000, 0.05));
      lastTime = time;
      if (time - lastPublish > 250) {
        publish();
        lastPublish = time;
      }
      device.rotation.y += (target.x - 0.35 + Math.sin(time / 4000) * 0.12 - device.rotation.y) * 0.04;
      device.rotation.x += (target.y + 0.08 - device.rotation.x) * 0.04;
      device.position.y = Math.sin(time / 1600) * 0.06;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (!reduce && visible && document.visibilityState === "visible") frame = requestAnimationFrame(render);
    };
    device.rotation.set(0.08, -0.35, 0);
    renderer.render(scene, camera);
    publish();
    sync();

    // Catch a bug: find the sprite under the pointer.
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const bugAt = (event: PointerEvent | MouseEvent) => {
      const box = renderer.domElement.getBoundingClientRect();
      pointerNdc.set(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1);
      raycaster.setFromCamera(pointerNdc, camera);
      const hit = raycaster.intersectObjects(bugs.filter((bug) => !bug.found).map((bug) => bug.sprite))[0];
      return hit ? bugs.find((bug) => bug.sprite === hit.object) : undefined;
    };
    const onCanvasMove = (event: PointerEvent) => {
      renderer.domElement.style.cursor = bugAt(event) ? "pointer" : "";
    };
    const onCanvasClick = (event: MouseEvent) => {
      const bug = bugAt(event);
      if (!bug) return;
      bug.found = true;
      bug.sprite.material.map = foundTexture;
      bug.sprite.material.needsUpdate = true;
      const found = bugs.flatMap((item, index) => (item.found ? [index] : []));
      try {
        sessionStorage.setItem(FOUND_KEY, JSON.stringify(found));
      } catch {
        // Storage blocked: still counts for this page view.
      }
      announce(found.length);
      renderer.render(scene, camera);
      publish();
    };
    renderer.domElement.addEventListener("pointermove", onCanvasMove, { passive: true });
    renderer.domElement.addEventListener("click", onCanvasClick);

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(element);
    const resizer = new ResizeObserver(() => {
      resize();
      renderer.render(scene, camera);
    });
    resizer.observe(element);
    const theme = new MutationObserver(() => {
      const next = getComputedStyle(document.documentElement);
      strong.color.set(next.getPropertyValue("--accent").trim());
      soft.color.set(next.getPropertyValue("--accent").trim());
      renderer.render(scene, camera);
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", sync);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizer.disconnect();
      theme.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", sync);
      renderer.domElement.removeEventListener("pointermove", onCanvasMove);
      renderer.domElement.removeEventListener("click", onCanvasClick);
      scene.traverse((object) => {
        if (object instanceof THREE.LineSegments) object.geometry.dispose();
        if (object instanceof THREE.Sprite) object.material.dispose();
      });
      inkTexture.dispose();
      foundTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} data-blueprint-scene="" aria-hidden="true" data-bug-avoid="" className="pointer-events-auto h-full w-full" />;
}

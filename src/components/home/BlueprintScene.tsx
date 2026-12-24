"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

// The 3D hero: a wireframe "system under test", a browser window drawn in blueprint
// lines with a test checklist on its screen, floating over a faint grid. It turns
// slowly and tilts toward the pointer. Desktop only (loaded after the page is ready),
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

export default function BlueprintScene() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const style = getComputedStyle(document.documentElement);
    const accent = () => new THREE.Color(style.getPropertyValue("--accent").trim() || "#0068c9");
    const ink = () => new THREE.Color(style.getPropertyValue("--muted").trim() || "#566174");

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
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
    const render = (time: number) => {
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
    sync();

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
      scene.traverse((object) => {
        if (object instanceof THREE.LineSegments) object.geometry.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} data-blueprint-scene="" aria-hidden="true" data-bug-avoid="" className="h-full w-full" />;
}

"use client";

import { useEffect } from "react";

const MAX_TILT = 5; // degrees at the card's edge

/**
 * Cards marked `data-tilt` lean toward the mouse (transform only) and settle back when it
 * leaves. Nothing happens on touch screens or with reduced motion.
 */
export function TiltCards() {
  useEffect(() => {
    const canTilt = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let current: HTMLElement | null = null;
    let frame = 0;

    const settle = (card: HTMLElement) => {
      card.style.transform = "";
      card.style.transition = "transform 300ms ease-out, opacity 200ms ease";
    };

    const onMove = (event: PointerEvent) => {
      if (!canTilt.matches || event.pointerType !== "mouse") return;
      const card = (event.target as Element | null)?.closest<HTMLElement>("[data-tilt]") ?? null;
      if (card !== current) {
        if (current) settle(current);
        current = card;
      }
      if (!card) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - 0.5;
        const y = (event.clientY - box.top) / box.height - 0.5;
        card.style.transition = "transform 80ms linear, opacity 200ms ease";
        card.style.transform = `perspective(900px) rotateX(${(-y * MAX_TILT * 2).toFixed(2)}deg) rotateY(${(x * MAX_TILT * 2).toFixed(2)}deg)`;
      });
    };

    const onLeave = () => {
      cancelAnimationFrame(frame);
      if (current) settle(current);
      current = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return null;
}

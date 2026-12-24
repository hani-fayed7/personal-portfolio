import type { CSSProperties } from "react";

/**
 * A paragraph whose words fill from muted to full ink as it scrolls through the window.
 * The fill is a CSS scroll-driven animation (see `.word-reveal` in globals.css): browsers
 * without it, and reduced motion, show the plain paragraph.
 */
export function WordReveal({ text, className }: { text: string; className?: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <p data-word-reveal className={`word-reveal ${className ?? ""}`} style={{ "--words": words.length } as CSSProperties}>
      {words.map((word, index) => (
        <span key={index} data-word style={{ "--i": index } as CSSProperties}>
          {word}
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </p>
  );
}

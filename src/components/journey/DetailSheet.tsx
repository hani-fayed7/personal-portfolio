"use client";

import { useEffect, useRef, useState } from "react";
import type { Detail } from "./content";

/** A project or job in full. The world slides to the left and this comes in from the right. */
export function DetailSheet({ detail, onClose, onClosed }: { detail: Detail | null; onClose: () => void; onClosed: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Kept while the sheet slides away, so it does not go blank on its way out.
  const [kept, setKept] = useState(detail);
  if (detail && detail !== kept) setKept(detail);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (detail) {
      if (!element.open) element.showModal();
      element.scrollTop = 0;
      // One frame later, so the slide has somewhere to start from.
      const frame = requestAnimationFrame(() => (element.dataset.shown = ""));
      document.documentElement.style.overflow = "hidden";
      document.documentElement.style.scrollbarGutter = "stable";
      return () => cancelAnimationFrame(frame);
    }
    delete element.dataset.shown;
    document.documentElement.style.overflow = "";
    document.documentElement.style.scrollbarGutter = "";
    if (!element.open) return;
    const timer = window.setTimeout(() => element.close(), 240);
    return () => window.clearTimeout(timer);
  }, [detail]);
  useEffect(
    () => () => {
      document.documentElement.style.overflow = "";
      document.documentElement.style.scrollbarGutter = "";
    },
    [],
  );

  return (
    <dialog
      ref={dialog}
      className="journey-sheet"
      aria-labelledby="journey-sheet-title"
      onClose={() => {
        // A browser can close a dialog by itself, for example at a second Escape.
        if (detail) onClose();
        onClosed();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      {kept ? (
        <article>
          <button type="button" className="site-button journey-close" data-quiet="" onClick={onClose}>
            Close
          </button>
          <h2 id="journey-sheet-title">{kept.title}</h2>
          <p className="journey-meta">{kept.meta}</p>
          {kept.lead ? <p className="journey-lead">{kept.lead}</p> : null}
          {kept.links.length ? (
            <p className="journey-actions">
              {kept.links.map((link) => (
                <a key={link.url} href={link.url} className="site-button">
                  {link.label}
                </a>
              ))}
            </p>
          ) : null}
          {kept.images.length ? (
            <div className="journey-photos">
              {kept.images.map((image) => (
                // eslint-disable-next-line @next/next/no-img-element -- the project's own photos
                <img key={image.src} src={image.src} alt={image.alt} />
              ))}
            </div>
          ) : null}
          {kept.parts.map((part) => (
            <div key={part.heading} className="journey-part">
              <h3>{part.heading}</h3>
              {part.text ? <p>{part.text}</p> : null}
              {part.list ? (
                <ul className="journey-points">
                  {part.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
          {kept.tools.length ? <p className="journey-meta">{kept.tools.join(", ")}</p> : null}
        </article>
      ) : null}
    </dialog>
  );
}

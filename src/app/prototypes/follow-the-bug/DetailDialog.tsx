"use client";

import { useEffect, useRef, useState } from "react";
import type { Detail } from "./content";

/** A project or job in full. The world slides to the left and this comes in from the right. */
export function DetailDialog({ detail, onClose }: { detail: Detail | null; onClose: () => void }) {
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
      className="ftb-detail"
      aria-labelledby="ftb-detail-title"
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
          <button type="button" className="ftb-button ftb-close" data-quiet="" onClick={onClose}>
            Close
          </button>
          <h2 id="ftb-detail-title">{kept.title}</h2>
          <p className="ftb-meta">{kept.meta}</p>
          {kept.lead ? <p className="ftb-lead">{kept.lead}</p> : null}
          {kept.links.length ? (
            <p className="ftb-actions">
              {kept.links.map((link) => (
                <a key={link.url} href={link.url} className="ftb-button">
                  {link.label}
                </a>
              ))}
            </p>
          ) : null}
          {kept.images.length ? (
            <div className="ftb-photos">
              {kept.images.map((image) => (
                // eslint-disable-next-line @next/next/no-img-element -- the project's own photos
                <img key={image.src} src={image.src} alt={image.alt} />
              ))}
            </div>
          ) : null}
          {kept.parts.map((part) => (
            <div key={part.heading} className="ftb-part">
              <h3>{part.heading}</h3>
              {part.text ? <p>{part.text}</p> : null}
              {part.list ? (
                <ul className="ftb-points">
                  {part.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
          {kept.tools.length ? <p className="ftb-meta">{kept.tools.join(", ")}</p> : null}
        </article>
      ) : null}
    </dialog>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { currentArea, followGuide, subscribeToArea } from "@/components/journey/guide";
import { ThemeToggle } from "./ThemeToggle";
import "./site.css";

const links = [
  { label: "About", area: "about" },
  { label: "Experience", area: "experience" },
  { label: "Skills", area: "skills" },
  { label: "Projects", area: "projects" },
] as const;

/** The header of every page. On the home page its links move along the journey. `brand` is the logo (see SiteBrand). */
export function SiteHeader({ brand }: { brand?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const area = useSyncExternalStore(subscribeToArea, currentArea, () => null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="site-header">
      <a href="#main" className="site-skip">
        Skip to content
      </a>
      <Link href="/fly" className="site-logo" onClick={(event) => followGuide(event, "top")}>
        {brand ?? <span aria-hidden="true">HF</span>}
        <span className="sr-only">Hani Fayed, home</span>
      </Link>
      <nav id="main-nav" aria-label="Main" data-open={open ? "" : undefined}>
        {links.map((link) => (
          <Link
            key={link.area}
            href={`/fly#${link.area}`}
            aria-current={area === link.area ? "true" : undefined}
            onClick={(event) => {
              setOpen(false);
              followGuide(event, link.area);
            }}
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <ThemeToggle />
      <Link href="/fly/contact" className="site-button" onClick={(event) => followGuide(event, "contact")}>
        Contact me
      </Link>
      <button ref={menuButton} type="button" className="site-menu-button" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen((now) => !now)}>
        Menu
      </button>
    </header>
  );
}

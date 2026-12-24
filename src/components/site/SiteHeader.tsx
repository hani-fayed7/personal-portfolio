"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CoverageBar } from "./CoverageBar";
import { ThemeToggle } from "./ThemeToggle";
import { button } from "@/components/ui/styles";

const links = [
  { label: "Projects", href: "/#projects" },
  { label: "Experience", href: "/#experience" },
  { label: "Skills", href: "/#skills" },
  { label: "Tests", href: "/#tests" },
  { label: "Contact", href: "/contact" },
];

/** `brand` is the logo (see SiteBrand); plain "HF" when none is given. */
export function SiteHeader({ brand }: { brand?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [focused, setFocused] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // Hide while scrolling down, show again on the way up (and always near the top).
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < 80) setHidden(false);
        else if (y > last + 4) setHidden(true);
        else if (y < last - 4) setHidden(false);
        last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const tucked = hidden && !open && !focused;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
      className={`sticky top-0 z-30 border-b border-grid bg-paper transition-transform duration-200 ease-out motion-reduce:transition-none ${tucked ? "-translate-y-full" : "translate-y-0"}`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-30 focus:bg-paper focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-4 md:px-10">
        <Link href="/" className="font-mono text-lg font-bold">
          {brand ?? <span aria-hidden="true">HF</span>}
          <span className="sr-only">Hani Fayed, home</span>
        </Link>
        <div className="flex items-center gap-2 md:gap-8">
          <nav
            id="main-nav"
            aria-label="Main"
            className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col border-b border-grid bg-paper px-5 pb-6 md:static md:flex md:flex-row md:border-0 md:bg-transparent md:p-0`}
          >
            <ul className="flex flex-col md:flex-row md:gap-7">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="block py-3 text-xl hover:text-accent md:py-2 md:text-base"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <ThemeToggle />
          <button
            ref={menuButton}
            type="button"
            aria-expanded={open}
            aria-controls="main-nav"
            onClick={() => setOpen((value) => !value)}
            className={`${button.secondary} md:hidden`}
          >
            Menu
          </button>
        </div>
      </div>
      <CoverageBar />
    </header>
  );
}

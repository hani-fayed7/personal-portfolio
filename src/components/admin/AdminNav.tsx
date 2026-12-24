"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { SignOutButton } from "./SignOutButton";
import { button } from "@/components/ui/styles";

const links = [
  { label: "Overview", href: "/admin" },
  { label: "Home and About", href: "/admin/site" },
  { label: "Experience", href: "/admin/experience" },
  { label: "Projects", href: "/admin/projects" },
  { label: "Skills", href: "/admin/skills" },
  { label: "Certifications", href: "/admin/certifications" },
  { label: "Education", href: "/admin/education" },
  { label: "Languages", href: "/admin/languages" },
  { label: "Files", href: "/admin/files" },
  { label: "Messages", href: "/admin/messages" },
  { label: "Test runs", href: "/admin/test-runs" },
];

export function AdminNav({ unread }: { unread: number }) {
  const pathname = usePathname();
  const isCurrent = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));
  return (
    <div className="flex flex-col gap-4 md:sticky md:top-6">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-sm font-bold">HF dashboard</p>
        <ThemeToggle />
      </div>
      <nav aria-label="Dashboard" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:overflow-visible md:px-0">
        <ul className="flex gap-1 md:flex-col">
          {links.map((link) => (
            <li key={link.href} className="shrink-0">
              <Link
                href={link.href}
                aria-current={isCurrent(link.href) ? "page" : undefined}
                className="relative flex min-h-11 items-center justify-between gap-3 rounded px-3 text-sm hover:bg-grid aria-[current=page]:bg-ink aria-[current=page]:text-paper"
              >
                {link.label}
                {link.label === "Messages" && unread > 0 ? (
                  <span className="rounded bg-accent px-1.5 font-mono text-xs text-paper">
                    <span className="sr-only">, </span>
                    {unread}
                    <span className="sr-only"> unread</span>
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex flex-wrap gap-2">
        {/* No preloading: building a public page from here could overlap a publish (see content-changed.ts). */}
        <Link href="/" prefetch={false} className={button.secondary}>
          View site
        </Link>
        <SignOutButton />
      </div>
    </div>
  );
}

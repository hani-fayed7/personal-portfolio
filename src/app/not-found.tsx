import type { Metadata } from "next";
import { NotFound } from "@/components/site/NotFound";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export const metadata: Metadata = { title: "Page not found · Hani Fayed" };

export default function GlobalNotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <NotFound />
      </main>
      <SiteFooter />
    </>
  );
}

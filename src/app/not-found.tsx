import type { Metadata } from "next";
import { NotFound } from "@/components/site/NotFound";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteBrand } from "@/components/site/SiteBrand";
import { SiteHeader } from "@/components/site/SiteHeader";

export const metadata: Metadata = { title: "Page not found" };

export default function GlobalNotFound() {
  return (
    <>
      <SiteHeader brand={<SiteBrand />} />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <NotFound />
      </main>
      <SiteFooter />
    </>
  );
}

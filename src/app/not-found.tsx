import type { Metadata } from "next";
import { Main } from "@/components/site/Main";
import { NotFound } from "@/components/site/NotFound";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteBrand } from "@/components/site/SiteBrand";
import { SiteHeader } from "@/components/site/SiteHeader";

export const metadata: Metadata = { title: "Page not found" };

export default function GlobalNotFound() {
  return (
    <>
      <div className="site-top">
        <SiteHeader brand={<SiteBrand />} />
      </div>
      <Main>
        <NotFound />
      </Main>
      <SiteFooter />
    </>
  );
}

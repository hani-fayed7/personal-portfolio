import { Suspense } from "react";
import { MagnifierLoader } from "@/components/site/MagnifierLoader";
import { PreviewBar } from "@/components/site/PreviewBar";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteBrand } from "@/components/site/SiteBrand";
import { SiteHeader } from "@/components/site/SiteHeader";
import { TiltCards } from "@/components/site/TiltCards";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <PreviewBar />
      </Suspense>
      <SiteHeader brand={<SiteBrand />} />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
      <SiteFooter />
      <MagnifierLoader />
      <TiltCards />
    </>
  );
}

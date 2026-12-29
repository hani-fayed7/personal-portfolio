import { Suspense } from "react";
import { MagnifierLoader } from "@/components/site/MagnifierLoader";
import { PreviewBar } from "@/components/site/PreviewBar";
import { SiteBrand } from "@/components/site/SiteBrand";
import { SiteHeader } from "@/components/site/SiteHeader";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="site-top">
        <Suspense fallback={null}>
          <PreviewBar />
        </Suspense>
        <SiteHeader brand={<SiteBrand />} />
      </div>
      {children}
      <MagnifierLoader />
    </>
  );
}

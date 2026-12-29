import { Suspense } from "react";
import { PreviewBar } from "@/components/site/PreviewBar";

/** The new design. The previous one ("Fly") is complete under /fly. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <PreviewBar />
      </Suspense>
      {children}
    </>
  );
}

import { ViewTransition } from "react";

/**
 * Wipes a page in from the left when you arrive from another page (see `.wipe` in
 * globals.css). It sits in each page, not the layout: layouts stay mounted, so they
 * never enter or exit. `default="none"` keeps it still for refreshes and Suspense reveals.
 */
export function PageWipe({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="wipe" exit="wipe" default="none">
      <div className="flex flex-1 flex-col">{children}</div>
    </ViewTransition>
  );
}

import type { Page } from "@playwright/test";

/** Counts calls to document.startViewTransition (Chromium supports it). */
export async function countViewTransitions(page: Page) {
  await page.addInitScript(() => {
    const original = document.startViewTransition?.bind(document);
    if (!original) return;
    (window as unknown as { viewTransitions: number }).viewTransitions = 0;
    document.startViewTransition = ((...args: Parameters<typeof original>) => {
      (window as unknown as { viewTransitions: number }).viewTransitions += 1;
      return original(...args);
    }) as typeof document.startViewTransition;
  });
  return () => page.evaluate(() => (window as unknown as { viewTransitions?: number }).viewTransitions ?? 0);
}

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

/**
 * Records the animations of every view transition that starts on the page:
 * each animation's name and its duration in milliseconds (Chromium supports it).
 */
export async function recordViewTransitionAnimations(page: Page) {
  await page.addInitScript(() => {
    const original = document.startViewTransition?.bind(document);
    if (!original) return;
    const store = window as unknown as { transitionAnimations: { name: string; duration: number }[] };
    store.transitionAnimations = [];
    document.startViewTransition = ((...args: Parameters<typeof original>) => {
      const transition = original(...args);
      transition.ready
        .then(() => {
          for (const animation of document.documentElement.getAnimations({ subtree: true })) {
            const timing = animation.effect?.getComputedTiming();
            store.transitionAnimations.push({
              name: (animation as CSSAnimation).animationName ?? "",
              duration: Number(timing?.duration ?? 0),
            });
          }
        })
        .catch(() => {});
      return transition;
    }) as typeof document.startViewTransition;
  });
  return () =>
    page.evaluate(
      () => (window as unknown as { transitionAnimations?: { name: string; duration: number }[] }).transitionAnimations ?? [],
    );
}

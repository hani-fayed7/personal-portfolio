import type { Page } from "@playwright/test";

/**
 * Whether the drawn cursor (the magnifier canvas and its lens) can be seen around a point:
 * the screen there looks different with the cursor layers shown and hidden.
 */
export async function cursorVisibleAt(page: Page, point: { x: number; y: number }, size = 12): Promise<boolean> {
  const clip = { x: Math.max(0, point.x - size / 2), y: Math.max(0, point.y - size / 2), width: size, height: size };
  const shown = await page.screenshot({ clip });
  await page.evaluate(() => {
    for (const element of document.querySelectorAll<HTMLElement>("canvas[data-magnifier-ring], [data-magnifier-lens]")) element.style.visibility = "hidden";
  });
  const hidden = await page.screenshot({ clip });
  await page.evaluate(() => {
    for (const element of document.querySelectorAll<HTMLElement>("canvas[data-magnifier-ring], [data-magnifier-lens]")) element.style.visibility = "";
  });
  return !shown.equals(hidden);
}

import { expect, type Locator } from "@playwright/test";

const look = (locator: Locator) =>
  locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.backgroundColor, style.color, style.borderColor, style.textDecorationLine].join(" | ");
  });

/** Passes when hovering visibly changes the control (colour, border or underline). */
export async function expectHoverFeedback(control: Locator) {
  await control.page().mouse.move(0, 0);
  const before = await look(control);
  await control.hover();
  await expect.poll(() => look(control), { message: "the control looks different when hovered" }).not.toBe(before);
}

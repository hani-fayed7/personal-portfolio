import { expect, test } from "../fixtures";
import { HomePage } from "../pages/HomePage";

test.describe("Light and dark themes", () => {
  test("light is the default, even when the device prefers dark", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    const home = new HomePage(page);
    await home.goto();

    await expect.poll(() => home.header.theme()).toBe("light");
    await expect(home.header.themeButton).toHaveAccessibleName("Switch to dark theme");
  });

  test("the theme button switches to dark and back", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();

    await home.header.themeButton.click();
    await expect.poll(() => home.header.theme()).toBe("dark");
    await expect(home.header.themeButton).toHaveAccessibleName("Switch to light theme");

    await home.header.themeButton.click();
    await expect.poll(() => home.header.theme()).toBe("light");
  });

  test("the chosen theme is remembered on the next visit", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await home.header.themeButton.click();

    await page.reload();

    await expect.poll(() => home.header.theme()).toBe("dark");
    await expect(home.header.themeButton).toHaveAccessibleName("Switch to light theme");
  });
});

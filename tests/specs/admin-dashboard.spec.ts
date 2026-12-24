import pages from "../data/admin-pages.json";
import { expectHoverFeedback } from "../support/hover";
import { expect, test } from "../fixtures";
import { AdminShell } from "../pages/admin/AdminShell";
import { ContentListPage } from "../pages/admin/ContentListPage";
import { ItemEditPage } from "../pages/admin/ItemEditPage";
import { PreviewBar } from "../pages/PreviewBar";
import { cursorVisibleAt } from "../support/cursor";

test.describe("Dashboard pages without signing in", () => {
  for (const { path } of pages) {
    test(`${path} redirects to the login page`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login$/);
    });
  }

  test("an admin page that doesn't exist also asks to sign in", async ({ page }) => {
    await page.goto("/admin/does-not-exist");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });
});

test.describe("Dashboard navigation", () => {
  test("the menu reaches every dashboard page", async ({ adminPage }) => {
    const shell = new AdminShell(adminPage);
    await adminPage.goto("/admin");

    for (const { nav, path, heading } of pages) {
      await shell.navLink(nav).click();
      await expect(adminPage).toHaveURL(new RegExp(`${path}$`));
      await expect(shell.heading).toHaveText(heading);
    }
  });

  test("the overview shows who is signed in and the latest test run", async ({ adminPage }) => {
    await adminPage.goto("/admin");

    await expect(adminPage.getByText("Signed in as info@hanifayed.me")).toBeVisible();
    await expect(adminPage.getByRole("main")).toContainText("No test runs yet.");
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 360, height: 740 } });

    test("no dashboard page scrolls sideways", async ({ adminPage }) => {
      for (const { path } of pages) {
        await adminPage.goto(path);
        const overflow = await adminPage.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, path).toBeLessThanOrEqual(0);
      }
    });
  });
});

test.describe("Dashboard buttons", () => {
  test("every kind of button responds to hover", async ({ adminPage }) => {
    await adminPage.goto("/admin/files");
    for (const name of ["Upload CV", "Remove CV", "Upload image"]) {
      await expectHoverFeedback(adminPage.getByRole("button", { name, exact: true }));
    }
    await adminPage.goto("/admin/projects");
    await expectHoverFeedback(adminPage.getByRole("link", { name: "Add a project" }));
    await expectHoverFeedback(adminPage.getByRole("main").getByRole("link", { name: "SauceDemo Test Automation" }));
  });
});

test.describe("Skills in the dashboard", () => {
  test("are grouped the same way as on the site", async ({ adminPage }) => {
    await adminPage.goto("/admin/skills");
    const main = adminPage.getByRole("main");

    for (const [group, skill] of [
      ["Programming languages", "Python"],
      ["Tools", "Playwright"],
      ["Ways of testing", "API testing"],
    ]) {
      const section = main.getByRole("region", { name: group });
      await expect(section.getByRole("heading", { level: 2 })).toHaveText(new RegExp(`^${group} \\(\\d+\\)$`));
      await expect(section.getByRole("link", { name: skill, exact: true })).toBeVisible();
    }
    await expect(main.getByRole("region", { name: "Tools" }).getByRole("link", { name: "Python", exact: true })).toHaveCount(0);
  });
});

test.describe("Dashboard theme", () => {
  test("the dashboard has the theme button too, and shares the choice with the site", async ({ adminPage }) => {
    await adminPage.goto("/admin");
    const themeButton = adminPage.getByRole("button", { name: /Switch to (dark|light) theme/ });

    await expect(themeButton).toHaveAccessibleName("Switch to dark theme");
    await themeButton.click();
    await expect(adminPage.locator("html")).toHaveAttribute("data-theme", "dark");

    await adminPage.goto("/");
    await expect(adminPage.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});

test.describe("Dashboard and the public site", () => {
  // Preloading a public page from the dashboard can build it at the very moment something is
  // published, and store the old content. The site is opened only when asked.
  test("the dashboard doesn't preload the public site", async ({ adminPage }) => {
    const preloads: string[] = [];
    adminPage.on("request", (request) => {
      const url = new URL(request.url());
      if (!url.pathname.startsWith("/admin") && !url.pathname.startsWith("/_next") && !url.pathname.startsWith("/api") && request.resourceType() !== "document" && !/\.(ico|png|jpe?g|webp|svg|css|js|woff2?)$/.test(url.pathname)) preloads.push(url.pathname + url.search);
    });
    await adminPage.goto("/admin");
    await expect(adminPage.getByRole("link", { name: "View site" })).toBeVisible();
    await adminPage.waitForTimeout(1500);
    expect(preloads).toEqual([]);
  });
});

test.describe("Dashboard cursor", () => {
  test("the magnifier cursor works here too, without any bugs", async ({ adminPage }) => {
    await adminPage.goto("/admin");
    await new AdminShell(adminPage).heading.waitFor();
    // The cursor loads after the page (its canvas is the sign); then move over the empty
    // margin left of the dashboard.
    await expect(adminPage.locator("canvas[data-page-bugs]")).toBeAttached();
    await adminPage.mouse.move(12, 600, { steps: 3 });

    await expect(adminPage.locator("[data-magnifier-lens]")).toBeVisible();
    await expect(adminPage.locator("[data-bug-counter]")).toHaveCount(0);
    expect(await adminPage.evaluate(() => getComputedStyle(document.body).cursor)).toBe("none");
  });

  test("the cursor stays on top of a confirmation popup", async ({ adminPage }) => {
    const list = new ContentListPage(adminPage, "projects");
    const edit = new ItemEditPage(adminPage);
    await list.goto();
    await list.rows().first().getByRole("link").first().click();
    await edit.delete.click();
    await expect(edit.confirmDialog).toBeVisible();

    // An empty spot inside the popup, near its top right corner.
    const box = (await edit.confirmDialog.boundingBox())!;
    const point = { x: Math.round(box.x + box.width - 14), y: Math.round(box.y + 14) };
    await adminPage.mouse.move(point.x - 30, point.y + 30);
    await adminPage.mouse.move(point.x, point.y, { steps: 3 });
    await adminPage.waitForTimeout(300);
    // The magnifier's ring, at its left edge (the middle shows the page enlarged).
    expect(await cursorVisibleAt(adminPage, { x: point.x - 13, y: point.y }, 14)).toBe(true);

    await edit.confirmDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(edit.confirmDialog).toBeHidden();
  });

  test("the ring around a link shows on the blue preview bar too", async ({ adminPage, browserName }) => {
    // Next's preview cookie is marked Secure, which WebKit doesn't keep on the plain-http test server.
    test.skip(browserName === "webkit", "Preview is checked in Chromium and Firefox");
    await adminPage.goto("/admin/preview?path=%2F&from=%2Fadmin");
    const bar = new PreviewBar(adminPage);
    await expect(bar.exit).toBeVisible();
    await expect(adminPage.locator("canvas[data-page-bugs]")).toBeAttached();

    const box = (await bar.exit.boundingBox())!;
    await adminPage.mouse.move(box.x + box.width / 2, box.y + box.height + 60);
    await adminPage.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 3 });
    await adminPage.waitForTimeout(400);
    // The ring's left side, a few pixels outside the link.
    expect(await cursorVisibleAt(adminPage, { x: Math.round(box.x - 4), y: Math.round(box.y + box.height / 2) }, 6)).toBe(true);
  });
});

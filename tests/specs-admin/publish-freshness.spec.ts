import { randomUUID } from "node:crypto";
import { expect, test } from "../fixtures";
import { ContentListPage } from "../pages/admin/ContentListPage";
import { ItemEditPage } from "../pages/admin/ItemEditPage";

// A page that a visitor caused to be built while something was being published can read
// the old content and still be stored as current (Next stamps a stored page with the time
// its build finished). So a few seconds after every publish, the public pages are built
// once more from fresh data. This checks that second build happens.
test.describe("Publishing while visitors are on the site", () => {
  test("a few seconds after a publish, the pages are built again from fresh data", async ({ adminPage, playwright, baseURL }) => {
    const list = new ContentListPage(adminPage, "languages");
    const edit = new ItemEditPage(adminPage);
    const name = `Freshlang ${randomUUID().slice(0, 8)}`;
    const home = async () => {
      const visitor = await playwright.request.newContext({ baseURL });
      const response = await visitor.get("/");
      const result = { cache: response.headers()["x-nextjs-cache"], shows: (await response.text()).includes(name) };
      await visitor.dispose();
      return result;
    };

    await list.goto();
    await list.addButton().click();
    await edit.fill({ Language: name, Level: "Basic" });
    await edit.publishItem();

    // Straight away: the new content, and then a stored copy of the page.
    expect((await home()).shows).toBe(true);
    await expect.poll(home, { intervals: [200] }).toEqual({ cache: "HIT", shows: true });
    // A few seconds later the stored copy is dropped and the page built again.
    await expect.poll(home, { timeout: 8000, intervals: [500] }).toEqual({ cache: "MISS", shows: true });

    await edit.deleteItem();
  });
});

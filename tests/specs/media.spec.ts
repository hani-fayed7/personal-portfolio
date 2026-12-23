import { randomUUID } from "node:crypto";
import { expect, test } from "../fixtures";
import { insertUnusedMedia, publishedSiteSettings } from "../support/database";

test.describe("Files: photos and the CV", () => {
  test("a published photo is served as an image", async ({ request }) => {
    const { portraitMediaId } = await publishedSiteSettings();

    const response = await request.get(`/media/${portraitMediaId}`);

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/jpeg");
    expect(response.headers()["cache-control"]).toContain("immutable");
  });

  test("an unknown file id is not found", async ({ request }) => {
    const response = await request.get(`/media/${randomUUID()}`);

    expect(response.status()).toBe(404);
  });

  test("an upload that no published content uses is not served", async ({ request }) => {
    const id = randomUUID();
    await insertUnusedMedia(id);

    const response = await request.get(`/media/${id}`);

    expect(response.status()).toBe(404);
  });

  test("the CV downloads as a PDF with a clear file name", async ({ request }) => {
    const response = await request.get("/cv");

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("application/pdf");
    expect(response.headers()["content-disposition"]).toBe('attachment; filename="Hani-Fayed-CV.pdf"');
  });
});

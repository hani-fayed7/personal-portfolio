import { describe, expect, it } from "vitest";
import { publishedMediaIds } from "@/content/media-ids";

describe("publishedMediaIds", () => {
  it("collects the portrait, the CV and project images", () => {
    const ids = publishedMediaIds(
      { cvMediaId: "cv-1", portraitMediaId: "portrait-1" },
      [{ images: [{ mediaId: "img-1", alt: "a" }] }, { images: [{ mediaId: "img-2", alt: "b" }] }],
    );
    expect([...ids].sort()).toEqual(["cv-1", "img-1", "img-2", "portrait-1"]);
  });

  it("is empty when nothing is published", () => {
    expect(publishedMediaIds(null, []).size).toBe(0);
  });

  it("skips a missing CV or portrait", () => {
    const ids = publishedMediaIds({ cvMediaId: null, portraitMediaId: null }, []);
    expect(ids.size).toBe(0);
  });
});

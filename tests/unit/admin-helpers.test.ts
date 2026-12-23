import { describe, expect, it } from "vitest";
import { parseLines, parseLinks } from "@/admin/form-values";
import { itemStatus } from "@/admin/status";

describe("itemStatus", () => {
  it("is 'Draft only' when never published", () => {
    expect(itemStatus({ name: "Python" }, null)).toBe("Draft only");
  });

  it("is 'Published' when the draft matches the published copy", () => {
    expect(itemStatus({ name: "Python", group: "languages" }, { group: "languages", name: "Python" })).toBe("Published");
  });

  it("is 'Unpublished changes' when the draft differs", () => {
    expect(itemStatus({ name: "Python 3" }, { name: "Python" })).toBe("Unpublished changes");
  });
});

describe("parseLines", () => {
  it("keeps one item per non-empty line, trimmed", () => {
    expect(parseLines("  First line \n\n Second\r\n   \nThird")).toEqual(["First line", "Second", "Third"]);
  });

  it("is empty for an empty box", () => {
    expect(parseLines("   \n")).toEqual([]);
  });
});

describe("parseLinks", () => {
  it("reads 'Label | URL' lines", () => {
    expect(parseLinks("GitHub repository | https://github.com/hani-fayed7/saucedemo\nDemo|https://example.com")).toEqual({
      links: [
        { label: "GitHub repository", url: "https://github.com/hani-fayed7/saucedemo" },
        { label: "Demo", url: "https://example.com" },
      ],
      error: null,
    });
  });

  it("explains a line without a separator", () => {
    expect(parseLinks("Just a label")).toEqual({
      links: [],
      error: 'Line 1: write the label, then " | ", then the web address.',
    });
  });
});

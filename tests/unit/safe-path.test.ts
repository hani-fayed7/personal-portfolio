import { describe, expect, it } from "vitest";
import { safePath } from "@/lib/safe-path";

describe("safePath", () => {
  it("keeps a path on this site", () => expect(safePath("/projects/x")).toBe("/projects/x"));
  it("keeps a home-page section", () => expect(safePath("/#skills")).toBe("/#skills"));
  it("refuses another site", () => expect(safePath("https://evil.example")).toBe("/"));
  it("refuses a protocol-relative address", () => expect(safePath("//evil.example")).toBe("/"));
  it("refuses a backslash trick", () => expect(safePath("/\\evil.example")).toBe("/"));
  it("falls back to the home page", () => expect(safePath(null)).toBe("/"));
});

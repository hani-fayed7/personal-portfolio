import { describe, expect, it } from "vitest";
import { safeAdminPath, safePath } from "@/lib/safe-path";

describe("safePath", () => {
  it("keeps a path on this site", () => expect(safePath("/projects/x")).toBe("/projects/x"));
  it("keeps a home-page section", () => expect(safePath("/#skills")).toBe("/#skills"));
  it("refuses another site", () => expect(safePath("https://evil.example")).toBe("/"));
  it("refuses a protocol-relative address", () => expect(safePath("//evil.example")).toBe("/"));
  it("refuses a backslash trick", () => expect(safePath("/\\evil.example")).toBe("/"));
  it("falls back to the home page", () => expect(safePath(null)).toBe("/"));
});

describe("safeAdminPath", () => {
  it("keeps a dashboard page", () => expect(safeAdminPath("/admin/projects/abc")).toBe("/admin/projects/abc"));
  it("keeps the overview", () => expect(safeAdminPath("/admin")).toBe("/admin"));
  it("sends a public page to the overview", () => expect(safeAdminPath("/projects/x")).toBe("/admin"));
  it("refuses a look-alike path", () => expect(safeAdminPath("/administrator")).toBe("/admin"));
  it("refuses another site", () => expect(safeAdminPath("https://evil.example/admin")).toBe("/admin"));
});

import { describe, expect, it } from "vitest";
import { formatMonth, formatRange } from "@/lib/format";

describe("dates", () => {
  it("formats a month", () => expect(formatMonth("2026-11")).toBe("Nov 2026"));
  it("formats a finished job", () => expect(formatRange("2024-12", "2026-08")).toBe("Dec 2024 – Aug 2026"));
  it("formats a current job", () => expect(formatRange("2026-09", null)).toBe("Sep 2026 – present"));
});

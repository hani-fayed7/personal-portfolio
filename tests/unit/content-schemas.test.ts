import { describe, expect, it } from "vitest";
import { ExperienceData, ProjectData, SkillData } from "@/content/schemas";

describe("content schemas", () => {
  it("accepts an ongoing job with no end date", () => {
    const job = ExperienceData.parse({
      company: "Cube Holdings",
      role: "QA Engineer",
      employmentType: "Full time",
      startDate: "2026-11",
      endDate: null,
      bullets: ["Test a payment aggregator platform."],
    });
    expect(job.endDate).toBeNull();
  });

  it("rejects an end date before the start date", () => {
    const result = ExperienceData.safeParse({
      company: "Xpertbot",
      role: "Quality Assurance Engineer",
      employmentType: "Intern",
      startDate: "2025-03",
      endDate: "2024-10",
      bullets: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a project slug with spaces or capitals", () => {
    const result = ProjectData.safeParse({
      slug: "Sauce Demo",
      title: "SauceDemo Test Automation",
      summary: "x",
      featured: true,
      tools: [],
      problem: "",
      approach: "",
      findings: "",
      highlights: [],
      links: [],
      images: [],
    });
    expect(result.success).toBe(false);
  });

  it("defaults a skill's links to no jobs and no projects", () => {
    const skill = SkillData.parse({ name: "Playwright", group: "tools" });
    expect(skill.experienceIds).toEqual([]);
    expect(skill.projectIds).toEqual([]);
  });
});

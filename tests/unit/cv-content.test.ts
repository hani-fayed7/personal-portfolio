import { describe, expect, it } from "vitest";
import {
  CertificationData,
  EducationData,
  ExperienceData,
  LanguageData,
  ProjectData,
  SiteSettingsData,
  SkillData,
} from "@/content/schemas";
import { cvContent } from "@/db/seed/cv-content";

const allText = JSON.stringify(cvContent);

describe("CV starting content", () => {
  it("has the five jobs, newest first", () => {
    expect(cvContent.experiences.map((job) => job.data.company)).toEqual([
      "Cube Holdings",
      "PixaTeq",
      "Geobaco Offshore Sal.",
      "Xpertbot",
      "Integrated Digital Systems (IDS)",
    ]);
  });

  it("has the three projects with SauceDemo featured first", () => {
    expect(cvContent.projects.map((project) => project.data.slug)).toEqual([
      "saucedemo-test-automation",
      "healthcare-careers-portal",
      "we-rescue-robot",
    ]);
    expect(cvContent.projects[0].data.featured).toBe(true);
  });

  it("is valid against every content schema", () => {
    cvContent.experiences.forEach((item) => ExperienceData.parse(item.data));
    cvContent.projects.forEach((item) => ProjectData.parse(item.data));
    cvContent.skills.forEach((item) => SkillData.parse(item.data));
    cvContent.certifications.forEach((item) => CertificationData.parse(item.data));
    cvContent.education.forEach((item) => EducationData.parse(item.data));
    cvContent.languages.forEach((item) => LanguageData.parse(item.data));
    SiteSettingsData.parse({ ...cvContent.site, cvMediaId: null, portraitMediaId: null });
  });

  it("links skills only to jobs and projects that exist", () => {
    const jobIds = new Set(cvContent.experiences.map((job) => job.id));
    const projectIds = new Set(cvContent.projects.map((project) => project.id));
    for (const skill of cvContent.skills) {
      skill.data.experienceIds.forEach((id) => expect(jobIds, skill.data.name).toContain(id));
      skill.data.projectIds.forEach((id) => expect(projectIds, skill.data.name).toContain(id));
    }
  });

  it("links Playwright to the jobs and projects where it was used", () => {
    const playwright = cvContent.skills.find((skill) => skill.data.name === "Playwright")!;
    const pixateq = cvContent.experiences.find((job) => job.data.company === "PixaTeq")!;
    expect(playwright.data.experienceIds).toEqual([pixateq.id]);
    expect(playwright.data.projectIds).toHaveLength(2);
  });

  it("uses the site email and never the phone number or the CV email", () => {
    expect(cvContent.site.email).toBe("info@hanifayed.me");
    expect(allText).not.toMatch(/\+\d{3}[\s-]?\d{6,}/); // no phone numbers
    expect(allText).not.toContain("outlook.com");
  });

  it("does not name the healthcare company", () => {
    expect(allText).not.toMatch(/bupa|talentera|bayt/i);
  });

  it("avoids the words ruled out for the site", () => {
    expect(allText).not.toMatch(/results-driven|passionate/i);
  });

  it("uses the intro agreed for the home page", () => {
    expect(cvContent.site.intro).toBe(
      "I test web, mobile and API products, and build automated test suites that catch problems before release.",
    );
  });
});

describe("skill links", () => {
  it("gives every tool and language an https link, and no way of testing a link", () => {
    for (const skill of cvContent.skills) {
      if (skill.data.group === "practices") expect(skill.data.url, skill.data.name).toBeUndefined();
      else expect(skill.data.url, skill.data.name).toMatch(/^https:\/\//);
    }
  });
});

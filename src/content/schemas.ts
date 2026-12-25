import { z } from "zod";

// The data stored in each content item's draft and published copies.

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Choose a month and year.");
const text = z.string().trim();
const required = text.min(1, "Fill in this field.");
const url = z.url("Enter a full web address, starting with https://");

/** The 3D object that stands at a job or project on the home page. */
export const stopObjects = ["payment", "apps", "migration", "login", "meeting", "cart", "application", "robot", "general"] as const;
export type StopObject = (typeof stopObjects)[number];
/** Empty or missing means nothing was chosen. */
const object = z.enum(["", ...stopObjects]).optional();

export const ExperienceData = z
  .object({
    company: required,
    role: required,
    employmentType: z.enum(["Full time", "Freelance", "Consultant", "Intern"]),
    startDate: month,
    endDate: month.nullable(),
    bullets: z.array(required),
    object,
  })
  .refine((job) => job.endDate === null || job.endDate >= job.startDate, {
    message: "The end date is before the start date.",
    path: ["endDate"],
  });
export type ExperienceData = z.infer<typeof ExperienceData>;

export const ProjectImage = z.object({ mediaId: required, alt: required });

export const ProjectData = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lower-case words joined by hyphens, like my-project."),
  title: required,
  summary: required,
  featured: z.boolean(),
  tools: z.array(required),
  problem: text,
  approach: text,
  findings: text,
  highlights: z.array(required),
  links: z.array(z.object({ label: required, url })),
  images: z.array(ProjectImage),
  object,
});
export type ProjectData = z.infer<typeof ProjectData>;

export const skillGroups = ["languages", "tools", "practices"] as const;

export const SkillData = z.object({
  name: required,
  group: z.enum(skillGroups),
  /** The tool's or language's official website. */
  url: url.optional(),
  /** A built-in logo by name; empty means no logo. Missing means "use the logo matching the name". */
  builtinLogo: z.string().optional(),
  /** An uploaded logo, which wins over the built-in one. */
  logoMediaId: z.string().nullable().optional(),
  experienceIds: z.array(z.string()).default([]),
  projectIds: z.array(z.string()).default([]),
});
export type SkillData = z.infer<typeof SkillData>;

export const CertificationData = z.object({
  name: required,
  issuer: text.optional(),
  /** Where the certificate can be checked or viewed. */
  url: url.optional(),
  /** An uploaded picture of the certificate. */
  imageMediaId: z.string().nullable().optional(),
});
export type CertificationData = z.infer<typeof CertificationData>;

export const EducationData = z.object({ school: required, degree: required, endDate: month });
export type EducationData = z.infer<typeof EducationData>;

export const LanguageData = z.object({ name: required, level: required });
export type LanguageData = z.infer<typeof LanguageData>;

export const SiteSettingsData = z.object({
  name: required,
  role: required,
  intro: required,
  about: required,
  email: z.email("Enter a valid email address."),
  linkedinUrl: url,
  githubUrl: url,
  cvMediaId: z.string().nullable(),
  portraitMediaId: z.string().nullable(),
  portraitAlt: text,
  /** The letters at the top left of every page; a logo image, when there is one, replaces them. */
  logoText: text.max(12, "Keep the logo text to 12 characters or fewer.").optional(),
  logoMediaId: z.string().nullable().optional(),
  /** The browser tab's icon; the default icon is used when there is none. */
  faviconMediaId: z.string().nullable().optional(),
});
export type SiteSettingsData = z.infer<typeof SiteSettingsData>;

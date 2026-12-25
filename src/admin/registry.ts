import type { z } from "zod";
import {
  CertificationData,
  EducationData,
  ExperienceData,
  LanguageData,
  ProjectData,
  skillGroups,
  SkillData,
  stopObjects,
} from "@/content/schemas";
import { builtInLogoNames } from "@/components/icons/brand-marks";
import { certifications, education, experiences, languages, projects, skills } from "@/db/schema";

// Every list-type content in the dashboard is described here once: its table,
// its schema, how its form looks and how an item is named in lists.

export type Field =
  | { name: string; label: string; kind: "text" | "textarea" | "url"; hint?: string; optional?: boolean }
  | { name: string; label: string; kind: "month"; hint?: string; optional?: boolean }
  | { name: string; label: string; kind: "lines"; hint: string }
  | { name: string; label: string; kind: "links"; hint: string }
  | { name: string; label: string; kind: "select"; options: { value: string; label: string }[]; hint?: string }
  | { name: string; label: string; kind: "checkbox"; hint?: string }
  | { name: string; label: string; kind: "skill-links" };

type Definition = {
  /** Shown as the page heading and in the menu. */
  label: string;
  /** "Add a …" */
  singular: string;
  table:
    | typeof experiences
    | typeof projects
    | typeof skills
    | typeof certifications
    | typeof education
    | typeof languages;
  schema: z.ZodType;
  fields: Field[];
  title: (data: Record<string, unknown>) => string;
  /** Where the item appears on the public site, for "Preview". */
  publicPath: (data: Record<string, unknown>) => string;
};

const objectField: Field = {
  name: "object",
  label: "3D object",
  kind: "select",
  hint: "What stands at this stop on the home page.",
  options: [
    { value: "", label: "Choose for me" },
    ...stopObjects.map((value) => ({
      value,
      label: {
        payment: "Card payment",
        apps: "Phone apps and a portal",
        migration: "Data moving between systems",
        login: "Sign-in form and a lock",
        meeting: "Meeting room",
        cart: "Shopping cart",
        application: "Application form and a bag",
        robot: "Rescue robot",
        general: "General",
      }[value],
    })),
  ],
};

export const contentTypes = {
  experience: {
    label: "Experience",
    singular: "job",
    table: experiences,
    schema: ExperienceData,
    fields: [
      { name: "role", label: "Role", kind: "text" },
      { name: "company", label: "Company", kind: "text" },
      {
        name: "employmentType",
        label: "Type",
        kind: "select",
        options: ["Full time", "Freelance", "Consultant", "Intern"].map((value) => ({ value, label: value })),
      },
      { name: "startDate", label: "Started", kind: "month" },
      { name: "endDate", label: "Ended", kind: "month", optional: true, hint: "Leave empty if you still work here." },
      { name: "bullets", label: "What you did", kind: "lines", hint: "One point per line. The first three show on the home page, the rest when someone opens the job." },
      objectField,
    ],
    title: (data) => `${data.role}, ${data.company}`,
    publicPath: () => "/#experience",
  },
  projects: {
    label: "Projects",
    singular: "project",
    table: projects,
    schema: ProjectData,
    fields: [
      { name: "title", label: "Title", kind: "text" },
      {
        name: "slug",
        label: "Address",
        kind: "text",
        hint: "The end of the page address: /projects/your-text. Lower-case words joined by hyphens.",
      },
      { name: "summary", label: "Summary", kind: "textarea", hint: "One or two sentences, shown on the home page." },
      { name: "problem", label: "The problem", kind: "textarea", optional: true },
      { name: "approach", label: "My approach", kind: "textarea", optional: true },
      {
        name: "findings",
        label: "What I found",
        kind: "textarea",
        optional: true,
        hint: "Leave empty to hide this section.",
      },
      { name: "highlights", label: "Highlights", kind: "lines", hint: "One point per line." },
      { name: "tools", label: "Tools", kind: "lines", hint: "One tool per line." },
      {
        name: "links",
        label: "Links",
        kind: "links",
        hint: "One per line: label | web address. A GitHub link becomes the \"Code on GitHub\" button.",
      },
      { name: "featured", label: "Featured", kind: "checkbox", hint: "Comes before the other projects on the home page." },
      objectField,
    ],
    title: (data) => String(data.title),
    publicPath: (data) => `/projects/${data.slug}`,
  },
  skills: {
    label: "Skills",
    singular: "skill",
    table: skills,
    schema: SkillData,
    fields: [
      { name: "name", label: "Name", kind: "text" },
      {
        name: "group",
        label: "Group",
        kind: "select",
        options: skillGroups.map((value) => ({
          value,
          label: { languages: "Programming languages", tools: "Tools", practices: "Ways of testing" }[value],
        })),
      },
      { name: "url", label: "Website", kind: "url", optional: true, hint: "Leave empty for no link." },
      {
        name: "builtinLogo",
        label: "Logo",
        kind: "select",
        options: [{ value: "", label: "No logo" }, ...builtInLogoNames().map((name) => ({ value: name, label: name }))],
      },
      { name: "links", label: "Used in", kind: "skill-links" },
    ],
    title: (data) => String(data.name),
    publicPath: () => "/#skills",
  },
  certifications: {
    label: "Certifications",
    singular: "certification",
    table: certifications,
    schema: CertificationData,
    fields: [
      { name: "name", label: "Name", kind: "text" },
      { name: "issuer", label: "Issued by", kind: "text", optional: true },
      { name: "url", label: "Link to the certificate", kind: "url", optional: true, hint: "Shown as a View certificate link." },
    ],
    title: (data) => String(data.name),
    publicPath: () => "/#skills",
  },
  education: {
    label: "Education",
    singular: "education entry",
    table: education,
    schema: EducationData,
    fields: [
      { name: "degree", label: "Degree", kind: "text" },
      { name: "school", label: "School", kind: "text" },
      { name: "endDate", label: "Finished", kind: "month" },
    ],
    title: (data) => `${data.degree}, ${data.school}`,
    publicPath: () => "/#about",
  },
  languages: {
    label: "Languages",
    singular: "language",
    table: languages,
    schema: LanguageData,
    fields: [
      { name: "name", label: "Language", kind: "text" },
      { name: "level", label: "Level", kind: "text", hint: "For example: Native, Fluent, Intermediate." },
    ],
    title: (data) => `${data.name} (${data.level})`,
    publicPath: () => "/#about",
  },
} satisfies Record<string, Definition>;

export type ContentType = keyof typeof contentTypes;

export function isContentType(value: string): value is ContentType {
  return Object.hasOwn(contentTypes, value);
}

export function definition(type: ContentType): Definition {
  return contentTypes[type];
}

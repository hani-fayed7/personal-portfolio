import type { CertificationData, EducationData, ExperienceData, LanguageData, ProjectData, SiteSettingsData, SkillData } from "@/content/schemas";
import { formatRange } from "@/lib/format";

// The stops along the line, made from the site's published content. Nothing here is invented.

export type StopKind =
  | "opening" | "about" | "payment" | "apps" | "migration" | "login" | "meeting"
  | "skills" | "training" | "cart" | "application" | "robot" | "contact" | "generic";

export type Detail = {
  title: string;
  meta: string;
  lead?: string;
  parts: { heading: string; text?: string; list?: string[] }[];
  tools: string[];
  links: { label: string; url: string }[];
  images: { src: string; alt: string }[];
};

export type StopSkill = { id: string; name: string; logo: string; group: SkillData["group"]; usedAt: string[] };

export type Stop = {
  id: string;
  kind: StopKind;
  /** The part of the menu this stop belongs to. */
  area: "top" | "about" | "experience" | "skills" | "projects" | "contact";
  /** Short name, for the map. */
  label: string;
  title: string;
  meta?: string;
  text?: string;
  points?: string[];
  more?: { label: string; detail: Detail };
  image?: string;
  skills?: StopSkill[];
  certificates?: { name: string; issuer?: string }[];
  facts?: { term: string; value: string }[];
};

export type Journey = {
  name: string;
  logo: string;
  logoImage: string | null;
  role: string;
  intro: string;
  email: string;
  linkedin: string;
  github: string;
  hasCv: boolean;
  stops: Stop[];
};

const jobKinds: Record<string, StopKind> = {
  "Cube Holdings": "payment",
  PixaTeq: "apps",
  "Geobaco Offshore Sal.": "migration",
  Xpertbot: "login",
  "Integrated Digital Systems (IDS)": "meeting",
};
const projectKinds: Record<string, StopKind> = {
  "saucedemo-test-automation": "cart",
  "healthcare-careers-portal": "application",
  "we-rescue-robot": "robot",
};

type Row<T> = T & { id: string };

export function makeJourney(data: {
  site: SiteSettingsData;
  jobs: Row<ExperienceData>[];
  projects: Row<ProjectData>[];
  skills: Row<SkillData>[];
  certifications: Row<CertificationData>[];
  education: Row<EducationData>[];
  languages: Row<LanguageData>[];
}): Journey {
  const { site, jobs, projects, skills, certifications, education, languages } = data;
  const names = new Map([...jobs.map((job) => [job.id, job.company] as const), ...projects.map((project) => [project.id, project.title] as const)]);
  const listed: StopSkill[] = skills.map((skill) => ({
    id: skill.id,
    name: skill.name,
    logo: skill.builtinLogo ?? skill.name,
    group: skill.group,
    usedAt: [...skill.experienceIds, ...skill.projectIds].flatMap((id) => names.get(id) ?? []),
  }));
  const stops: Stop[] = [
    { id: "top", kind: "opening", area: "top", label: "Start", title: site.name, meta: site.role, text: site.intro },
    {
      id: "about",
      kind: "about",
      area: "about",
      label: "About",
      title: "About me",
      text: site.about,
      image: site.portraitMediaId ? `/media/${site.portraitMediaId}` : undefined,
      facts: [
        ...education.map((item) => ({ term: item.school, value: item.degree })),
        ...(languages.length ? [{ term: "Languages", value: languages.map((item) => `${item.name} (${item.level.toLowerCase()})`).join(", ") }] : []),
      ],
    },
    ...jobs.map((job): Stop => {
      const meta = `${job.employmentType}, ${formatRange(job.startDate, job.endDate)}`;
      return {
        id: `job-${job.id.slice(-4)}`,
        kind: jobKinds[job.company] ?? "generic",
        area: "experience",
        label: job.company.replace(/ \(.*\)$| Offshore Sal\.$/, ""),
        title: job.company,
        meta: `${job.role}\n${meta}`,
        points: job.bullets.slice(0, 3),
        more:
          job.bullets.length > 3
            ? {
                label: `Read all ${job.bullets.length} points`,
                detail: { title: job.company, meta: `${job.role}, ${meta.charAt(0).toLowerCase()}${meta.slice(1)}`, parts: [{ heading: job.endDate ? "What I did there" : "What I do there", list: job.bullets }], tools: listed.filter((skill) => skill.usedAt.includes(job.company)).map((skill) => skill.name), links: [], images: [] },
              }
            : undefined,
      };
    }),
    { id: "skills", kind: "skills", area: "skills", label: "Skills", title: "Skills", text: "Press a tool to see where I used it.", skills: listed },
    { id: "training", kind: "training", area: "skills", label: "Training", title: "Certifications and training", certificates: certifications.map((item) => ({ name: item.name, issuer: item.issuer })) },
    ...projects.map((project): Stop => ({
      id: project.slug,
      kind: projectKinds[project.slug] ?? "generic",
      area: "projects",
      label: project.title.replace(/ Test Automation$|^Healthcare Company |^W\.E /, ""),
      title: project.title,
      text: project.summary,
      more: {
        label: "Open the project",
        detail: {
          title: project.title,
          meta: project.tools.join(", "),
          lead: project.summary,
          parts: [
            { heading: "The problem", text: project.problem },
            { heading: "What I did", text: project.approach },
            { heading: "What I found", text: project.findings },
            { heading: "Highlights", list: project.highlights },
          ].filter((part) => part.text || part.list?.length),
          tools: [],
          links: project.links,
          images: project.images.map((image) => ({ src: `/media/${image.mediaId}`, alt: image.alt })),
        },
      },
    })),
    { id: "contact", kind: "contact", area: "contact", label: "Contact", title: "Contact me", text: "Write to me about a QA role, a project, or a bug you can't pin down." },
  ];
  return {
    name: site.name,
    logo: site.logoText || "HF",
    logoImage: site.logoMediaId ? `/media/${site.logoMediaId}` : null,
    role: site.role,
    intro: site.intro,
    email: site.email,
    linkedin: site.linkedinUrl,
    github: site.githubUrl,
    hasCv: Boolean(site.cvMediaId),
    stops,
  };
}

import { brandMarks } from "@/components/icons/brand-marks";
import type {
  CertificationData,
  EducationData,
  ExperienceData,
  LanguageData,
  ProjectData,
  SiteSettingsData,
  SkillData,
  StopObject,
} from "@/content/schemas";
import { formatRange } from "@/lib/format";
import { fitName } from "./name";
import font from "./space-grotesk-shapes.json";

// The stops along the line, made from the published content. Nothing here is invented.

/** What stands at a stop. Jobs and projects choose theirs in the dashboard. */
export type StopKind = StopObject | "opening" | "about" | "skills" | "training" | "contact";
export type Area = "top" | "about" | "experience" | "skills" | "projects" | "contact";

export type Detail = {
  title: string;
  meta: string;
  lead?: string;
  parts: { heading: string; text?: string; list?: string[] }[];
  tools: string[];
  links: { label: string; url: string }[];
  images: { src: string; alt: string }[];
};

/** `logo` names a built-in logo; `image` is an uploaded one, which wins. */
export type StopSkill = { id: string; name: string; logo: string | null; image: string | null; url?: string; group: SkillData["group"]; usedAt: string[] };
export type StopCertificate = { id: string; name: string; issuer?: string; url?: string; image: string | null };

export type Stop = {
  /** Its address on the page. The first stop of each part of the menu has that part's name. */
  id: string;
  kind: StopKind;
  /** The part of the menu this stop belongs to. */
  area: Area;
  title: string;
  meta?: string;
  text?: string;
  points?: string[];
  /** Opens the rest beside the 3D world. A project also has its own page. */
  more?: { id: string; label: string; href?: string; detail: Detail };
  image?: string;
  /** Says what the image shows, for people who can't see it. */
  imageAlt?: string;
  skills?: StopSkill[];
  certificates?: StopCertificate[];
  facts?: { term: string; value: string }[];
};

export type Journey = {
  name: string;
  /** The size of the name's letters: 1, or less for a name that would not fit. */
  fit: number;
  role: string;
  email: string;
  linkedin: string;
  github: string;
  hasCv: boolean;
  stops: Stop[];
};

/** The objects made for the jobs and projects of the CV, by their id, so a new name keeps them. */
const made: Record<string, StopObject> = {
  "5b0c2f9e-1a0e-4c1e-9d0a-0c0b6a1e0001": "payment",
  "5b0c2f9e-1a0e-4c1e-9d0a-0c0b6a1e0002": "apps",
  "5b0c2f9e-1a0e-4c1e-9d0a-0c0b6a1e0003": "migration",
  "5b0c2f9e-1a0e-4c1e-9d0a-0c0b6a1e0004": "login",
  "5b0c2f9e-1a0e-4c1e-9d0a-0c0b6a1e0005": "meeting",
  "7d3e9a41-6b2f-4f7c-8e51-2a9d4c7e0001": "cart",
  "7d3e9a41-6b2f-4f7c-8e51-2a9d4c7e0002": "application",
  "7d3e9a41-6b2f-4f7c-8e51-2a9d4c7e0003": "robot",
};
const objectOf = (item: { id: string; object?: StopObject | "" }): StopObject => item.object || made[item.id] || "general";

const media = (id?: string | null) => (id ? `/media/${id}` : null);

function builtInLogo(skill: SkillData) {
  const name = skill.builtinLogo ?? skill.name;
  return skill.group !== "practices" && (brandMarks[name] || name === "Jam") ? name : null;
}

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
  const { site, jobs, skills, certifications, education, languages } = data;
  const projects = [...data.projects.filter((project) => project.featured), ...data.projects.filter((project) => !project.featured)];
  const names = new Map([...jobs.map((job) => [job.id, job.company] as const), ...projects.map((project) => [project.id, project.title] as const)]);

  const stops: Stop[] = [
    { id: "top", kind: "opening", area: "top", title: site.name, meta: site.role, text: site.intro },
    {
      id: "about",
      kind: "about",
      area: "about",
      title: "About me",
      text: site.about,
      image: media(site.portraitMediaId) ?? undefined,
      imageAlt: (site.portraitMediaId && site.portraitAlt) || undefined,
      facts: [
        ...education.map((item) => ({ term: item.school, value: item.degree })),
        ...(languages.length ? [{ term: "Languages", value: languages.map((item) => `${item.name} (${item.level.toLowerCase()})`).join(", ") }] : []),
      ],
    },
    ...jobs.map((job): Stop => {
      const when = formatRange(job.startDate, job.endDate);
      return {
        id: `job-${job.id}`,
        kind: objectOf(job),
        area: "experience",
        title: job.company,
        meta: `${job.role}\n${job.employmentType}, ${when}`,
        points: job.bullets.slice(0, 3),
        more:
          job.bullets.length > 3
            ? {
                id: job.id,
                label: `Read all ${job.bullets.length} points`,
                detail: {
                  title: job.company,
                  meta: `${job.role}, ${job.employmentType.toLowerCase()}, ${when}`,
                  parts: [{ heading: job.endDate ? "What I did there" : "What I do there", list: job.bullets }],
                  tools: skills.filter((skill) => skill.experienceIds.includes(job.id)).map((skill) => skill.name),
                  links: [],
                  images: [],
                },
              }
            : undefined,
      };
    }),
  ];
  if (skills.length)
    stops.push({
      id: "skills",
      kind: "skills",
      area: "skills",
      title: "Skills",
      text: "Press a tool to see where I used it.",
      skills: skills.map((skill) => ({
        id: skill.id,
        name: skill.name,
        logo: skill.logoMediaId ? null : builtInLogo(skill),
        image: media(skill.logoMediaId),
        url: skill.url,
        group: skill.group,
        usedAt: [...skill.experienceIds, ...skill.projectIds].flatMap((id) => names.get(id) ?? []),
      })),
    });
  if (certifications.length)
    stops.push({
      id: "training",
      kind: "training",
      area: "skills",
      title: "Certifications and training",
      certificates: certifications.map(({ id, name, issuer, url, imageMediaId }) => ({ id, name, issuer, url, image: media(imageMediaId) })),
    });
  stops.push(
    ...projects.map((project): Stop => ({
      id: `project-${project.slug}`,
      kind: objectOf(project),
      area: "projects",
      title: project.title,
      text: project.summary,
      more: {
        id: project.id,
        label: "Open the project",
        href: `/fly/projects/${project.slug}`,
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
    { id: "contact", kind: "contact", area: "contact", title: "Contact me", text: "Write to me about a QA role, a project, or a bug you can't pin down." },
  );
  // The menu, and links such as /#projects, go to the first stop of each part.
  const parts = new Set<Area>();
  for (const stop of stops) {
    if (!parts.has(stop.area)) stop.id = stop.area;
    parts.add(stop.area);
  }
  return {
    name: site.name,
    fit: fitName(site.name, font),
    role: site.role,
    email: site.email,
    linkedin: site.linkedinUrl,
    github: site.githubUrl,
    hasCv: Boolean(site.cvMediaId),
    stops,
  };
}

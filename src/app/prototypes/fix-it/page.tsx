import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { brandMarks } from "@/components/icons/brand-marks";
import { FixIt, type Skill } from "@/components/prototypes/fix-it/FixIt";
import { getCertifications, getEducation, getExperiences, getLanguages, getProjects, getSite, getSkills } from "@/content/public";
import { formatRange } from "@/lib/format";
import { sendContactMessage } from "@/app/fly/(pages)/contact/actions";

// A prototype for the redesign (phase 5c), kept apart from the real pages and out of search
// engines. It shows the published content, like every public page.
export const metadata: Metadata = { title: "Prototype: fix it", robots: { index: false, follow: false } };

// The prototype's own font (free, from Google Fonts): one sans whose weight and width both change.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });

export default async function FixItPrototype() {
  const [site, jobs, projects, skills, certifications, education, languages] = await Promise.all([
    getSite(),
    getExperiences(),
    getProjects(),
    getSkills(),
    getCertifications(),
    getEducation(),
    getLanguages(),
  ]);
  if (!site) {
    return (
      <main id="main" className="p-8">
        <p>This prototype needs published content. Publish the home page on the dashboard first.</p>
      </main>
    );
  }
  // A skill's logo, by the dashboard's rule: an uploaded one wins; else the one chosen there, or the one that matches the name.
  const sign = (skill: (typeof skills)[number]): Skill => {
    const named = skill.builtinLogo ?? skill.name;
    const logo = skill.group !== "practices" && (brandMarks[named] || named === "Jam") ? named : null;
    return { name: skill.name, group: skill.group, logo: skill.logoMediaId ? null : logo, image: skill.logoMediaId ? `/media/${skill.logoMediaId}` : null };
  };
  // Which skills a job or a project used is set on the dashboard, skill by skill.
  const usedIn = (key: "experienceIds" | "projectIds", id: string): Skill[] => skills.filter((skill) => (skill[key] ?? []).includes(id)).map(sign);
  // The experience is a line of time: the earliest job first, whatever order the dashboard lists them in.
  const inTime = [...jobs].sort((a, b) => a.startDate.localeCompare(b.startDate) || (a.endDate ?? "9999").localeCompare(b.endDate ?? "9999"));
  return (
    <FixIt
      fonts={archivo.variable}
      send={sendContactMessage}
      content={{
        name: site.name,
        role: site.role,
        intro: site.intro,
        about: site.about,
        email: site.email,
        linkedinUrl: site.linkedinUrl,
        githubUrl: site.githubUrl,
        hasCv: Boolean(site.cvMediaId),
        portrait: site.portraitMediaId ? { src: `/media/${site.portraitMediaId}`, alt: site.portraitAlt } : null,
        jobs: inTime.map((job) => ({
          id: job.id,
          role: job.role,
          company: job.company,
          period: formatRange(job.startDate, job.endDate),
          kind: job.employmentType,
          line: job.bullets[0] ?? "",
          skills: usedIn("experienceIds", job.id),
        })),
        projects: projects.map((project) => ({ id: project.id, slug: project.slug, title: project.title, summary: project.summary, skills: usedIn("projectIds", project.id) })),
        certifications: certifications.map((item) => ({ id: item.id, name: item.name, issuer: item.issuer ?? "", image: item.imageMediaId ? `/media/${item.imageMediaId}` : null })),
        education: education.map((item) => ({ id: item.id, degree: item.degree, school: item.school, year: item.endDate.slice(0, 4) })),
        languages: languages.map((item) => ({ id: item.id, name: item.name, level: item.level })),
        skills: skills.map((skill) => ({
          ...sign(skill),
          used: [
            ...jobs.filter((job) => (skill.experienceIds ?? []).includes(job.id)).map((job) => job.company),
            ...projects.filter((project) => (skill.projectIds ?? []).includes(project.id)).map((project) => project.title),
          ],
        })),
      }}
    />
  );
}

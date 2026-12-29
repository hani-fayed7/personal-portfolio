import type { Metadata } from "next";
import { Archivo, Instrument_Serif } from "next/font/google";
import { TwoViews } from "@/components/prototypes/two-views/TwoViews";
import { getCertifications, getEducation, getExperiences, getLanguages, getProjects, getSite, getSkills } from "@/content/public";
import { formatRange } from "@/lib/format";

// A prototype for the redesign (phase 5c), kept apart from the real pages and out of search
// engines. It shows the published content, like every public page.
export const metadata: Metadata = { title: "Prototype: two views", robots: { index: false, follow: false } };

// The prototype's own fonts (both free, from Google Fonts): a heavy sans whose width can change,
// and an italic serif to set against it.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument-serif", display: "swap" });

export default async function TwoViewsPrototype() {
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
  return (
    <TwoViews
      fonts={`${archivo.variable} ${serif.variable}`}
      content={{
        name: site.name,
        role: site.role,
        intro: site.intro,
        about: site.about,
        email: site.email,
        linkedinUrl: site.linkedinUrl,
        githubUrl: site.githubUrl,
        jobs: jobs.map((job) => ({ id: job.id, role: job.role, company: job.company, period: formatRange(job.startDate, job.endDate) })),
        skills: skills.map((skill) => ({ id: skill.id, name: skill.name, group: skill.group })),
        projects: projects.map((project) => ({ id: project.id, slug: project.slug, title: project.title, summary: project.summary })),
        certifications: certifications.map((item) => ({ id: item.id, name: item.name, issuer: item.issuer ?? "" })),
        education: education.map((item) => ({ id: item.id, text: `${item.degree}, ${item.school}` })),
        languages: languages.map((item) => ({ id: item.id, text: `${item.name} (${item.level.toLowerCase()})` })),
      }}
    />
  );
}

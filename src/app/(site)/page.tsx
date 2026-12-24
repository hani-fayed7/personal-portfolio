import { About } from "@/components/home/About";
import { Experience } from "@/components/home/Experience";
import { Opening } from "@/components/home/Opening";
import { Skills } from "@/components/home/Skills";
import { TestsSection } from "@/components/home/TestsSection";
import { ProjectsSection } from "@/components/home/ProjectsSection";
import {
  getCertifications,
  getEducation,
  getExperiences,
  getLanguages,
  getLatestTestRun,
  getProjects,
  getSite,
  getSkills,
} from "@/content/public";
import { PageWipe } from "@/components/site/PageWipe";

export default async function HomePage() {
  const [site, jobs, projects, skills, certifications, education, languages, run] = await Promise.all([
    getSite(),
    getExperiences(),
    getProjects(),
    getSkills(),
    getCertifications(),
    getEducation(),
    getLanguages(),
    getLatestTestRun(),
  ]);

  if (!site) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-24 md:px-10">
        <h1 className="text-5xl font-bold">Hani Fayed</h1>
        <p className="mt-4 text-ink-2">This site is being set up. Please check back soon.</p>
      </div>
    );
  }

  return (
    <PageWipe>
      <Opening site={site} />
      <About site={site} education={education} languages={languages} />
      <Experience jobs={jobs} />
      <Skills skills={skills} certifications={certifications} />
      <ProjectsSection projects={projects} />
      <TestsSection run={run} />
    </PageWipe>
  );
}

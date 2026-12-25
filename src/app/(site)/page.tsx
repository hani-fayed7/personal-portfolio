import { Journey } from "@/components/journey/Journey";
import { makeJourney } from "@/components/journey/content";
import "@/components/journey/journey.css";
import { Main } from "@/components/site/Main";
import { getCertifications, getEducation, getExperiences, getLanguages, getProjects, getSite, getSkills } from "@/content/public";

export default async function HomePage() {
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
      <Main>
        <div className="mx-auto w-full max-w-6xl px-5 py-24 md:px-10">
          <h1 className="text-5xl font-bold">Hani Fayed</h1>
          <p className="mt-4 text-ink-2">This site is being set up. Please check back soon.</p>
        </div>
      </Main>
    );
  }

  return (
    <Main>
      <Journey journey={makeJourney({ site, jobs, projects, skills, certifications, education, languages })} />
    </Main>
  );
}

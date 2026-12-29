import Link from "next/link";
import { Main } from "@/components/site/Main";
import { getCertifications, getEducation, getExperiences, getLanguages, getProjects, getSite, getSkills } from "@/content/public";
import { formatRange } from "@/lib/format";

// The starting point of the new design: the published content, with no design yet.
// The section ids are the ones the dashboard's preview links go to (src/admin/registry.ts).

function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`start-${id}`} className="space-y-3">
      <h2 id={`start-${id}`} className="text-xl font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

const link = "text-accent underline underline-offset-4";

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

  return (
    <Main>
      <div className="mx-auto w-full max-w-2xl space-y-12 px-6 py-16">
        <header className="space-y-3">
          <h1 className="text-3xl font-bold">{site?.name ?? "Hani Fayed"}</h1>
          <p>{site?.role ?? "QA Engineer"}</p>
          {site ? <p>{site.intro}</p> : <p>This site is being set up. Please check back soon.</p>}
          <p>
            <Link href="/fly" className={link}>
              See the previous design
            </Link>
          </p>
        </header>

        {site ? (
          <Part id="about" title="About">
            <p>{site.about}</p>
            <ul>
              {education.map((item) => (
                <li key={item.id}>
                  {item.degree}, {item.school}
                </li>
              ))}
              {languages.map((item) => (
                <li key={item.id}>
                  {item.name} ({item.level.toLowerCase()})
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {jobs.length ? (
          <Part id="experience" title="Experience">
            <ul className="space-y-1">
              {jobs.map((job) => (
                <li key={job.id}>
                  {job.role}, {job.company} ({formatRange(job.startDate, job.endDate)})
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {skills.length || certifications.length ? (
          <Part id="skills" title="Skills and certifications">
            <p>{skills.map((skill) => skill.name).join(", ")}</p>
            <ul>
              {certifications.map((item) => (
                <li key={item.id}>{item.name}</li>
              ))}
            </ul>
          </Part>
        ) : null}

        {projects.length ? (
          <Part id="projects" title="Projects">
            <ul className="space-y-3">
              {projects.map((project) => (
                <li key={project.id}>
                  <Link href={`/projects/${project.slug}`} prefetch={false} className={link}>
                    {project.title}
                  </Link>
                  <p>{project.summary}</p>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {site ? (
          <Part id="contact" title="Contact">
            <p>
              <a href={`mailto:${site.email}`} className={link}>
                {site.email}
              </a>
            </p>
          </Part>
        ) : null}
      </div>
    </Main>
  );
}

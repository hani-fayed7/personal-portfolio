import Link from "next/link";
import { ViewTransition } from "react";
import type { ProjectData } from "@/content/schemas";
import { button } from "@/components/ui/styles";
import { Section } from "./Section";

type Project = ProjectData & { id: string };

function StarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7z" />
    </svg>
  );
}

/** A featured project: first, in its own tinted panel, with a label and a clear call to read more. */
function FeaturedProject({ project }: { project: Project }) {
  return (
    <article data-tilt data-project-id={project.id} data-project-name={project.title} className="relative overflow-hidden rounded-2xl border border-accent/35 bg-accent/[0.04] p-6 md:p-10">
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-accent" />
      <p className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-medium text-paper">
        <StarIcon />
        Featured project
      </p>
      <h3 className="mt-5 text-3xl font-bold tracking-tight md:text-4xl">
        <Link href={`/projects/${project.slug}`} className="transition-colors hover:text-accent">
          <ViewTransition name={`project-${project.slug}`} share="morph" default="none">
            <span className="inline-block">{project.title}</span>
          </ViewTransition>
        </Link>
      </h3>
      <p className="mt-4 max-w-3xl text-lg text-ink-2">{project.summary}</p>
      <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tools">
        {project.tools.map((tool) => (
          <li key={tool} className="rounded-full border border-ink/15 bg-paper px-3 py-1 font-mono text-xs text-ink-2">
            {tool}
          </li>
        ))}
      </ul>
      <Link href={`/projects/${project.slug}`} className={`${button.primary} mt-7`}>
        Read the case study
      </Link>
    </article>
  );
}

// Featured projects come first, in a panel; the rest follow as a ruled list.
// Images live on each project's own page.
export function ProjectsSection({ projects }: { projects: Project[] }) {
  const featured = projects.filter((project) => project.featured);
  const others = projects.filter((project) => !project.featured);

  return (
    <Section id="projects" title="Projects">
      {featured.length ? (
        <div className="mb-10 space-y-6">
          {featured.map((project) => (
            <FeaturedProject key={project.id} project={project} />
          ))}
        </div>
      ) : null}
      <ul className="border-t-2 border-ink">
        {others.map((project) => (
          <li key={project.id} data-project-id={project.id} data-project-name={project.title} className="border-b border-grid py-10">
            <article className="max-w-3xl">
              <h3 className="text-3xl font-bold tracking-tight md:text-4xl">
                <Link href={`/projects/${project.slug}`} className="transition-colors hover:text-accent">
                  <ViewTransition name={`project-${project.slug}`} share="morph" default="none">
                    <span className="inline-block">{project.title}</span>
                  </ViewTransition>
                </Link>
              </h3>
              <p className="mt-4 text-lg text-ink-2">{project.summary}</p>
              <p className="mt-4 font-mono text-sm text-muted">{project.tools.join(", ")}</p>
            </article>
          </li>
        ))}
      </ul>
    </Section>
  );
}

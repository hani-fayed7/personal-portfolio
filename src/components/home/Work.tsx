import Link from "next/link";
import type { ProjectData } from "@/content/schemas";
import { Section } from "./Section";

type Project = ProjectData & { id: string };

// Every project gets the same treatment; images live on each project's own page.
export function Work({ projects }: { projects: Project[] }) {
  return (
    <Section id="work" title="Work">
      <ul className="border-t-2 border-ink">
        {projects.map((project) => (
          <li key={project.id} data-project-id={project.id} className="border-b border-grid py-10">
            <article className="max-w-3xl">
              <h3 className="text-3xl font-bold tracking-tight md:text-4xl">
                <Link href={`/projects/${project.slug}`} className="transition-colors hover:text-accent">
                  {project.title}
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

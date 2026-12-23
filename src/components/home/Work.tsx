import Image from "next/image";
import Link from "next/link";
import type { ProjectData } from "@/content/schemas";
import { Section } from "./Section";

type Project = ProjectData & { id: string };

export function Work({ projects }: { projects: Project[] }) {
  const featured = projects.filter((project) => project.featured);
  const others = projects.filter((project) => !project.featured);

  return (
    <Section id="work" title="Work">
      {featured.map((project) => (
        <article key={project.id} data-project-id={project.id} className="border-y-2 border-ink py-10">
          <h3 className="text-4xl font-bold tracking-tight md:text-6xl">
            <Link href={`/projects/${project.slug}`} className="hover:text-accent">
              {project.title}
            </Link>
          </h3>
          <p className="mt-6 max-w-3xl text-xl leading-snug text-ink-2">{project.summary}</p>
          <p className="mt-6 font-mono text-sm text-muted">{project.tools.join(", ")}</p>
        </article>
      ))}
      <ul>
        {others.map((project) => {
          const image = project.images[0];
          return (
            <li key={project.id} data-project-id={project.id} className="border-b border-grid py-10">
              <article className="grid gap-6 md:grid-cols-12">
                <div className="md:col-span-8">
                  <h3 className="text-3xl font-bold tracking-tight">
                    <Link href={`/projects/${project.slug}`} className="hover:text-accent">
                      {project.title}
                    </Link>
                  </h3>
                  <p className="mt-4 max-w-2xl text-lg text-ink-2">{project.summary}</p>
                  <p className="mt-4 font-mono text-sm text-muted">{project.tools.join(", ")}</p>
                </div>
                {image ? (
                  <div className="relative aspect-[4/3] overflow-hidden rounded md:col-span-4">
                    <Image
                      src={`/media/${image.mediaId}`}
                      alt={image.alt}
                      fill
                      sizes="(min-width: 768px) 25vw, 90vw"
                      className="object-cover"
                    />
                  </div>
                ) : null}
              </article>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

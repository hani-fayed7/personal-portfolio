import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { SuiteGrid } from "@/components/project/SuiteGrid";
import { getProjectBySlug, getProjects } from "@/content/public";
import { button } from "@/components/ui/styles";
import { PageWipe } from "@/components/site/PageWipe";

export async function generateStaticParams() {
  const projects = await getProjects();
  // Cache Components needs at least one value; an unknown slug renders the 404 page.
  return projects.length ? projects.map((project) => ({ slug: project.slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const project = await getProjectBySlug((await params).slug);
  if (!project) return { title: "Page not found" };
  return { title: project.title, description: project.summary, openGraph: { title: project.title, description: project.summary } };
}

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-4 border-t border-grid py-12 md:grid-cols-12 md:gap-10">
      <h2 id={id} className="text-2xl font-bold md:col-span-4">
        {title}
      </h2>
      <div className="max-w-2xl text-lg leading-relaxed text-ink-2 md:col-span-8">{children}</div>
    </section>
  );
}

// Projects published after the build aren't prerendered, so their address is
// request-time data. The page waits for it (no fallback), which keeps the title
// morph from the project list working: the page renders in the same step as the click.
export const instant = false;

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const project = await getProjectBySlug((await params).slug);
  if (!project) notFound();

  const repo = project.links.find((link) => link.url.startsWith("https://github.com/"));
  const otherLinks = project.links.filter((link) => link !== repo);

  return (
    <PageWipe>
      <article className="mx-auto w-full max-w-6xl px-5 pb-24 pt-12 md:px-10 md:pt-16">
        <Link href="/#projects" className="text-ink-2 underline-offset-4 hover:underline">
          All projects
        </Link>
        <ViewTransition name={`project-${project.slug}`} share="morph" default="none">
          <h1 className="mt-8 max-w-4xl text-5xl font-bold leading-[0.95] tracking-tight md:text-7xl">{project.title}</h1>
        </ViewTransition>
        <p className="mt-8 max-w-3xl text-xl leading-snug text-ink-2 md:text-2xl">{project.summary}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
          <p className="font-mono text-sm text-muted">{project.tools.join(", ")}</p>
          {repo ? (
            <a
              href={repo.url}
              className={button.secondary}
            >
              Code on GitHub
            </a>
          ) : null}
        </div>

        {project.slug === "saucedemo-test-automation" ? <SuiteGrid count={64} /> : null}

        <div className="mt-16">
          {project.problem ? (
            <Block id="problem" title="The problem">
              <p>{project.problem}</p>
            </Block>
          ) : null}
          {project.approach ? (
            <Block id="approach" title="My approach">
              <p>{project.approach}</p>
            </Block>
          ) : null}
          {project.findings ? (
            <Block id="findings" title="What I found">
              <p>{project.findings}</p>
            </Block>
          ) : null}
          {project.highlights.length ? (
            <Block id="highlights" title="Highlights">
              <ul className="list-disc space-y-2 pl-5 marker:text-muted">
                {project.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Block>
          ) : null}
          {otherLinks.length ? (
            <Block id="links" title="Links">
              <ul className="space-y-2">
                {otherLinks.map((link) => (
                  <li key={link.url}>
                    <a href={link.url} className="text-accent underline underline-offset-4">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}
        </div>

        {project.images.length ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {project.images.map((image) => (
              <div key={image.mediaId} className="relative aspect-[4/5] overflow-hidden rounded">
                <Image
                  src={`/media/${image.mediaId}`}
                  alt={image.alt}
                  fill
                  sizes="(min-width: 640px) 45vw, 90vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        ) : null}
      </article>
    </PageWipe>
  );
}

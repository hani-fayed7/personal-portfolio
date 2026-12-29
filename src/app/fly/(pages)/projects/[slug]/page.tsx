import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SuiteGrid } from "@/components/project/SuiteGrid";
import { getProjectBySlug, getProjects } from "@/content/public";
import { PageWipe } from "@/components/site/PageWipe";

export async function generateStaticParams() {
  const projects = await getProjects();
  // Cache Components needs at least one value; an unknown slug renders the 404 page.
  return projects.length ? projects.map((project) => ({ slug: project.slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/fly/projects/[slug]">): Promise<Metadata> {
  const project = await getProjectBySlug((await params).slug);
  if (!project) return { title: "Page not found" };
  return { title: project.title, description: project.summary, openGraph: { title: project.title, description: project.summary } };
}

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="site-part">
      <h2 id={id}>{title}</h2>
      <div>{children}</div>
    </section>
  );
}

// Projects published after the build aren't prerendered, so their address is
// request-time data. The page waits for it (no fallback), so it appears in one step.
export const instant = false;

export default async function ProjectPage({ params }: PageProps<"/fly/projects/[slug]">) {
  const project = await getProjectBySlug((await params).slug);
  if (!project) notFound();

  const repo = project.links.find((link) => link.url.startsWith("https://github.com/"));
  const otherLinks = project.links.filter((link) => link !== repo);

  return (
    <PageWipe>
      <article className="site-page">
        <Link href="/fly#projects" className="site-back">
          All projects
        </Link>
        <h1>{project.title}</h1>
        <p className="site-lead">{project.summary}</p>
        <p className="site-meta">{project.tools.join(", ")}</p>
        {repo ? (
          <p className="site-actions">
            <a href={repo.url} className="site-button">
              Code on GitHub
            </a>
          </p>
        ) : null}

        {project.slug === "saucedemo-test-automation" ? <SuiteGrid count={64} /> : null}

        <div>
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
              <ul className="site-points">
                {project.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Block>
          ) : null}
          {otherLinks.length ? (
            <Block id="links" title="Links">
              <ul className="site-points">
                {otherLinks.map((link) => (
                  <li key={link.url}>
                    <a href={link.url}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}
        </div>

        {project.images.length ? (
          <div className="site-photos">
            {project.images.map((image) => (
              <div key={image.mediaId}>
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

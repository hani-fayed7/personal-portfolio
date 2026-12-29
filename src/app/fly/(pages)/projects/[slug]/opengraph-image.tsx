import { getProjectBySlug, getSite } from "@/content/public";
import { shareCard, shareCardSize } from "@/lib/share-card";

export const size = shareCardSize;
export const contentType = "image/png";
export const alt = "The project's title and summary on a blueprint grid.";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const [project, site] = await Promise.all([getProjectBySlug((await params).slug), getSite()]);
  return shareCard({
    title: project?.title ?? "Project",
    line: project?.summary,
    footer: `${site?.name ?? "Hani Fayed"}, ${site?.role ?? "QA Engineer"}`,
  });
}

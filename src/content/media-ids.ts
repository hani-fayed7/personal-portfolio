type SiteMedia = { cvMediaId: string | null; portraitMediaId: string | null } | null;
type ProjectMedia = { images: { mediaId: string; alt?: string }[] };

/** Ids of every uploaded file that published content uses. Only these are served publicly. */
export function publishedMediaIds(site: SiteMedia, projects: ProjectMedia[]): Set<string> {
  const ids = new Set<string>();
  if (site?.cvMediaId) ids.add(site.cvMediaId);
  if (site?.portraitMediaId) ids.add(site.portraitMediaId);
  for (const project of projects) for (const image of project.images) ids.add(image.mediaId);
  return ids;
}

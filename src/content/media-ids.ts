type SiteMedia = {
  cvMediaId: string | null;
  portraitMediaId: string | null;
  logoMediaId?: string | null;
  faviconMediaId?: string | null;
} | null;
type ProjectMedia = { images: { mediaId: string; alt?: string }[] };
type SkillMedia = { logoMediaId?: string | null };
type CertificationMedia = { imageMediaId?: string | null };

/** Ids of every uploaded file that published content uses. Only these are served publicly. */
export function publishedMediaIds(
  site: SiteMedia,
  projects: ProjectMedia[],
  skills: SkillMedia[] = [],
  certifications: CertificationMedia[] = [],
): Set<string> {
  const ids = new Set<string>();
  if (site?.cvMediaId) ids.add(site.cvMediaId);
  if (site?.portraitMediaId) ids.add(site.portraitMediaId);
  if (site?.logoMediaId) ids.add(site.logoMediaId);
  if (site?.faviconMediaId) ids.add(site.faviconMediaId);
  for (const project of projects) for (const image of project.images) ids.add(image.mediaId);
  for (const skill of skills) if (skill.logoMediaId) ids.add(skill.logoMediaId);
  for (const certification of certifications) if (certification.imageMediaId) ids.add(certification.imageMediaId);
  return ids;
}

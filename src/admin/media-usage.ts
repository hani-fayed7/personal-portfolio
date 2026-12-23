import { db } from "@/db/client";
import { certifications, projects, siteSettings, skills } from "@/db/schema";
import { publishedMediaIds } from "@/content/media-ids";

/** Every file id used by a draft or a published copy of any content. */
export async function mediaInUse(): Promise<Set<string>> {
  const [sites, work, tools, certs] = await Promise.all([
    db.select().from(siteSettings),
    db.select().from(projects),
    db.select().from(skills),
    db.select().from(certifications),
  ]);
  const ids = new Set<string>();
  for (const site of sites) {
    for (const id of publishedMediaIds(site.draft, [])) ids.add(id);
    for (const id of publishedMediaIds(site.published, [])) ids.add(id);
  }
  for (const project of work) {
    for (const copy of [project.draft, project.published]) for (const image of copy?.images ?? []) ids.add(image.mediaId);
  }
  for (const skill of tools) {
    for (const copy of [skill.draft, skill.published]) if (copy?.logoMediaId) ids.add(copy.logoMediaId);
  }
  for (const cert of certs) {
    for (const copy of [cert.draft, cert.published]) if (copy?.imageMediaId) ids.add(copy.imageMediaId);
  }
  return ids;
}

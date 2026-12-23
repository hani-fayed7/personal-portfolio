import type { MetadataRoute } from "next";
import { getProjects } from "@/content/public";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  const projects = await getProjects();
  return [
    { url: site, priority: 1 },
    { url: `${site}/contact`, priority: 0.5 },
    ...projects.map((project) => ({ url: `${site}/projects/${project.slug}`, priority: 0.8 })),
  ];
}

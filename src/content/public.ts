import { asc, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { draftMode } from "next/headers";
import { db } from "@/db/client";
import {
  certifications,
  education,
  experiences,
  languages,
  media,
  projects,
  siteSettings,
  skills,
  testChecks,
  testRuns,
} from "@/db/schema";
import { publishedMediaIds } from "./media-ids";

// Everything public pages show comes from here: published content only, except
// while the signed-in admin previews drafts (Draft Mode, turned on by /admin/preview).
// Results are cached until content is published again (tag "content"), so
// pages keep working from the cache if the database is briefly unavailable.
// In Draft Mode, Next.js re-runs these on every request and caches nothing.

export const CONTENT_TAG = "content";

function cached() {
  cacheLife("max");
  cacheTag(CONTENT_TAG);
}

/** Published copies, or every draft while previewing. */
async function visible<T>(rows: { id: string; draft: T; published: T | null }[]) {
  const { isEnabled: preview } = await draftMode();
  return rows.flatMap((row) => {
    const data = preview ? row.draft : row.published;
    return data ? [{ id: row.id, ...data }] : [];
  });
}

export async function getSite() {
  "use cache";
  cached();
  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.id, "site"));
  if (!row) return null;
  const { isEnabled: preview } = await draftMode();
  return preview ? row.draft : row.published;
}

export async function getExperiences() {
  "use cache";
  cached();
  return visible(await db.select().from(experiences).orderBy(asc(experiences.position)));
}

export async function getProjects() {
  "use cache";
  cached();
  return visible(await db.select().from(projects).orderBy(asc(projects.position)));
}

export async function getProjectBySlug(slug: string) {
  "use cache";
  cached();
  return (await getProjects()).find((project) => project.slug === slug) ?? null;
}

export async function getSkills() {
  "use cache";
  cached();
  return visible(await db.select().from(skills).orderBy(asc(skills.position)));
}

export async function getCertifications() {
  "use cache";
  cached();
  return visible(await db.select().from(certifications).orderBy(asc(certifications.position)));
}

export async function getEducation() {
  "use cache";
  cached();
  return visible(await db.select().from(education).orderBy(asc(education.position)));
}

export async function getLanguages() {
  "use cache";
  cached();
  return visible(await db.select().from(languages).orderBy(asc(languages.position)));
}

/** A file record, only if published content uses it. */
export async function getPublishedMedia(id: string) {
  "use cache";
  cached();
  const allowed = publishedMediaIds(await getSite(), await getProjects(), await getSkills(), await getCertifications());
  if (!allowed.has(id)) return null;
  const [row] = await db.select().from(media).where(eq(media.id, id));
  return row ?? null;
}

export type TestRun = typeof testRuns.$inferSelect & { checks: (typeof testChecks.$inferSelect)[] };

export const TEST_RUNS_TAG = "test-runs";

/** The most recent stored test run, or null when none has been published yet. */
export async function getLatestTestRun(): Promise<TestRun | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TEST_RUNS_TAG);
  const [run] = await db.select().from(testRuns).orderBy(desc(testRuns.startedAt)).limit(1);
  if (!run) return null;
  const checks = await db
    .select()
    .from(testChecks)
    .where(eq(testChecks.runId, run.id))
    .orderBy(asc(testChecks.position));
  return { ...run, checks };
}

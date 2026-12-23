import { asc, desc, eq, isNotNull } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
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

// Everything public pages show comes from here: published content only.
// Results are cached until content is published again (tag "content"), so
// pages keep working from the cache if the database is briefly unavailable.

export const CONTENT_TAG = "content";

function cached() {
  cacheLife("max");
  cacheTag(CONTENT_TAG);
}

const publishedOnly = <T>(rows: { id: string; published: T | null }[]) =>
  rows.flatMap((row) => (row.published ? [{ id: row.id, ...row.published }] : []));

export async function getSite() {
  "use cache";
  cached();
  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.id, "site"));
  return row?.published ?? null;
}

export async function getExperiences() {
  "use cache";
  cached();
  return publishedOnly(
    await db.select().from(experiences).where(isNotNull(experiences.published)).orderBy(asc(experiences.position)),
  );
}

export async function getProjects() {
  "use cache";
  cached();
  return publishedOnly(
    await db.select().from(projects).where(isNotNull(projects.published)).orderBy(asc(projects.position)),
  );
}

export async function getProjectBySlug(slug: string) {
  "use cache";
  cached();
  return (await getProjects()).find((project) => project.slug === slug) ?? null;
}

export async function getSkills() {
  "use cache";
  cached();
  return publishedOnly(
    await db.select().from(skills).where(isNotNull(skills.published)).orderBy(asc(skills.position)),
  );
}

export async function getCertifications() {
  "use cache";
  cached();
  return publishedOnly(
    await db
      .select()
      .from(certifications)
      .where(isNotNull(certifications.published))
      .orderBy(asc(certifications.position)),
  );
}

export async function getEducation() {
  "use cache";
  cached();
  return publishedOnly(
    await db.select().from(education).where(isNotNull(education.published)).orderBy(asc(education.position)),
  );
}

export async function getLanguages() {
  "use cache";
  cached();
  return publishedOnly(
    await db.select().from(languages).where(isNotNull(languages.published)).orderBy(asc(languages.position)),
  );
}

/** A file record, only if published content uses it. */
export async function getPublishedMedia(id: string) {
  "use cache";
  cached();
  const allowed = publishedMediaIds(await getSite(), await getProjects());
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

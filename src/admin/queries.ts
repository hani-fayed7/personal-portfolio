import { asc, desc, eq, isNull, sql } from "drizzle-orm";
import "server-only";
import { db } from "@/db/client";
import { contactMessages, experiences, media, projects, siteSettings, testRuns } from "@/db/schema";
import { definition, type ContentType } from "./registry";
import { itemStatus } from "./status";

// Dashboard reads: drafts included. Only used behind requireAdmin().

export type AdminItem = {
  id: string;
  position: number;
  draft: Record<string, unknown>;
  published: Record<string, unknown> | null;
  title: string;
  status: ReturnType<typeof itemStatus>;
};

export async function listItems(type: ContentType): Promise<AdminItem[]> {
  const def = definition(type);
  const rows = await db.select().from(def.table).orderBy(asc(def.table.position));
  return rows.map((row) => toItem(type, row));
}

export async function getItem(type: ContentType, id: string): Promise<AdminItem | null> {
  const def = definition(type);
  const [row] = await db.select().from(def.table).where(eq(def.table.id, id));
  return row ? toItem(type, row) : null;
}

function toItem(type: ContentType, row: { id: string; position: number; draft: unknown; published: unknown }): AdminItem {
  const draft = row.draft as Record<string, unknown>;
  return {
    id: row.id,
    position: row.position,
    draft,
    published: (row.published as Record<string, unknown> | null) ?? null,
    title: definition(type).title(draft),
    status: itemStatus(row.draft, row.published ?? null),
  };
}

/** Jobs and projects a skill can be linked to, by their draft titles. */
export async function skillLinkOptions() {
  const [jobs, work] = await Promise.all([
    db.select({ id: experiences.id, draft: experiences.draft }).from(experiences).orderBy(asc(experiences.position)),
    db.select({ id: projects.id, draft: projects.draft }).from(projects).orderBy(asc(projects.position)),
  ]);
  return {
    experiences: jobs.map((job) => ({ id: job.id, label: `${job.draft.role}, ${job.draft.company}` })),
    projects: work.map((project) => ({ id: project.id, label: project.draft.title })),
  };
}

export async function getSiteSettingsRow() {
  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.id, "site"));
  return row ?? null;
}

export async function unreadMessageCount(): Promise<number> {
  const [row] = await db.select({ total: sql<number>`count(*)` }).from(contactMessages).where(isNull(contactMessages.readAt));
  return Number(row?.total ?? 0);
}

export async function listMessages() {
  return db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
}

export async function getMessage(id: string) {
  const [row] = await db.select().from(contactMessages).where(eq(contactMessages.id, id));
  return row ?? null;
}

export async function listTestRuns(limit = 20) {
  return db.select().from(testRuns).orderBy(desc(testRuns.startedAt)).limit(limit);
}

/** Uploaded images, newest first. */
export async function libraryImages() {
  return db
    .select({ id: media.id, altText: media.altText, fileName: media.fileName })
    .from(media)
    .where(eq(media.kind, "image"))
    .orderBy(desc(media.createdAt));
}

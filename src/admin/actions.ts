"use server";

import { randomUUID } from "node:crypto";
import { and, eq, ne, or, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { projects, skills } from "@/db/schema";
import { CONTENT_TAG } from "@/content/public";
import { requireAdmin } from "@/lib/admin-guard";
import { forgetProjectSlugs } from "@/lib/project-slugs";
import { readItemForm, type FieldErrors } from "./form-data";
import { definition, isContentType, type ContentType } from "./registry";

export type EditState =
  | { status: "idle" }
  | { status: "saved"; message: string }
  | { status: "invalid"; errors: FieldErrors; message: string; values: SubmittedValues };

/** What was typed, returned with errors so the form can show it again. */
export type SubmittedValues = Record<string, string | string[]>;

function submitted(form: FormData): SubmittedValues {
  const values: SubmittedValues = {};
  for (const key of new Set(form.keys())) {
    if (key.startsWith("$ACTION") || key === "intent") continue;
    const all = form.getAll(key).map(String);
    values[key] = key === "experienceIds" || key === "projectIds" ? all : all[0];
  }
  return values;
}

/** The public site shows published content from a cache: clear it after anything that changes it. */
function publicContentChanged() {
  updateTag(CONTENT_TAG);
  forgetProjectSlugs();
}

function checkType(type: string): ContentType {
  if (!isContentType(type)) throw new Error("Unknown content type");
  return type;
}

async function slugTaken(slug: string, exceptId: string | null): Promise<boolean> {
  const sameSlug = or(eq(projects.slug, slug), sql`JSON_UNQUOTE(JSON_EXTRACT(${projects.published}, '$.slug')) = ${slug}`);
  const rows = await db
    .select({ id: projects.id })
    .from(projects)
    .where(exceptId ? and(sameSlug, ne(projects.id, exceptId)) : sameSlug);
  return rows.length > 0;
}

/** Saves the edit form as a draft; with intent "publish" it also publishes. */
export async function saveItem(
  typeName: string,
  id: string | null,
  _previous: EditState,
  form: FormData,
): Promise<EditState> {
  await requireAdmin();
  const type = checkType(typeName);
  const def = definition(type);
  const publish = form.get("intent") === "publish";

  let current: Record<string, unknown> | null = null;
  if (id) {
    const [row] = await db.select().from(def.table).where(eq(def.table.id, id));
    if (!row) return { status: "invalid", errors: {}, message: "This item no longer exists.", values: submitted(form) };
    current = row.draft as Record<string, unknown>;
  }

  const { data, errors } = readItemForm(type, form, current);
  if (!data) return { status: "invalid", errors, message: "Check the highlighted fields.", values: submitted(form) };

  if (type === "projects" && (await slugTaken(String(data.slug), id))) {
    return {
      status: "invalid",
      errors: { slug: "Another project already uses this address." },
      message: "Check the highlighted fields.",
      values: submitted(form),
    };
  }

  const extra = type === "projects" ? { slug: String(data.slug) } : {};
  const now = new Date();
  let itemId = id;
  if (!itemId) {
    itemId = randomUUID();
    const [{ last }] = await db
      .select({ last: sql<number | null>`max(${def.table.position})` })
      .from(def.table);
    await db.insert(def.table).values({
      id: itemId,
      position: (last ?? -1) + 1,
      draft: data as never,
      published: publish ? (data as never) : null,
      publishedAt: publish ? now : null,
      ...extra,
    });
  } else {
    await db
      .update(def.table)
      .set({ draft: data as never, ...(publish ? { published: data as never, publishedAt: now } : {}), ...extra })
      .where(eq(def.table.id, itemId));
  }

  if (publish) publicContentChanged();
  if (!id) redirect(`/admin/${type}/${itemId}?notice=${publish ? "published" : "saved"}`);
  refresh();
  return { status: "saved", message: publish ? "Published." : "Draft saved." };
}

export async function publishItem(typeName: string, id: string) {
  await requireAdmin();
  const def = definition(checkType(typeName));
  await db
    .update(def.table)
    .set({ published: sql`${def.table.draft}`, publishedAt: new Date() })
    .where(eq(def.table.id, id));
  publicContentChanged();
  refresh();
}

/** Throws away unpublished changes: the draft goes back to the published version. */
export async function discardDraft(typeName: string, id: string) {
  await requireAdmin();
  const def = definition(checkType(typeName));
  await db
    .update(def.table)
    .set({ draft: sql`${def.table.published}` })
    .where(and(eq(def.table.id, id), sql`${def.table.published} IS NOT NULL`));
  refresh();
}

export async function unpublishItem(typeName: string, id: string) {
  await requireAdmin();
  const def = definition(checkType(typeName));
  await db.update(def.table).set({ published: null, publishedAt: null }).where(eq(def.table.id, id));
  publicContentChanged();
  refresh();
}

/** Saves a new order for a whole list (ids from first to last). */
export async function reorderItems(typeName: string, ids: string[]) {
  await requireAdmin();
  const def = definition(checkType(typeName));
  const rows = await db.select({ id: def.table.id }).from(def.table);
  const known = new Set(rows.map((row) => row.id));
  if (ids.length !== known.size || !ids.every((id) => known.has(id))) throw new Error("The list changed; reload and try again.");
  await db.transaction(async (tx) => {
    for (const [position, id] of ids.entries()) await tx.update(def.table).set({ position }).where(eq(def.table.id, id));
  });
  publicContentChanged();
}

/**
 * Reorders some items among themselves (skills within one group): they swap
 * their existing positions, so items outside the group keep theirs.
 */
export async function reorderSome(typeName: string, ids: string[]) {
  await requireAdmin();
  const def = definition(checkType(typeName));
  const rows = await db.select({ id: def.table.id, position: def.table.position }).from(def.table);
  const positions = rows.filter((row) => ids.includes(row.id)).map((row) => row.position).sort((a, b) => a - b);
  if (positions.length !== ids.length) throw new Error("The list changed; reload and try again.");
  await db.transaction(async (tx) => {
    for (const [index, id] of ids.entries()) await tx.update(def.table).set({ position: positions[index] }).where(eq(def.table.id, id));
  });
  publicContentChanged();
}

/** Deletes an item. Skills linked to a deleted job or project lose that link. */
export async function deleteItem(typeName: string, id: string) {
  await requireAdmin();
  const type = checkType(typeName);
  const def = definition(type);
  await db.transaction(async (tx) => {
    await tx.delete(def.table).where(eq(def.table.id, id));
    if (type === "experience" || type === "projects") {
      const key = type === "experience" ? "experienceIds" : "projectIds";
      const linked = await tx.select().from(skills);
      for (const skill of linked) {
        const strip = <T extends Record<string, unknown> | null>(data: T): T =>
          data ? ({ ...data, [key]: (data[key] as string[]).filter((other) => other !== id) } as T) : data;
        if ((skill.draft[key] as string[]).includes(id) || (skill.published?.[key] as string[] | undefined)?.includes(id)) {
          await tx
            .update(skills)
            .set({ draft: strip(skill.draft), published: strip(skill.published) })
            .where(eq(skills.id, skill.id));
        }
      }
    }
  });
  publicContentChanged();
  redirect(`/admin/${type}?notice=deleted`);
}

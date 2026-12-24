"use server";

import { eq } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { db } from "@/db/client";
import { certifications, media, projects, siteSettings, skills } from "@/db/schema";
import { CONTENT_TAG } from "@/content/public";
import { SiteSettingsData, type ProjectData } from "@/content/schemas";
import { requireAdmin } from "@/lib/admin-guard";
import { checkUpload, extensionFor } from "@/lib/file-type";
import { forgetProjectSlugs } from "@/lib/project-slugs";
import { deleteUploadFile, saveUpload } from "@/lib/uploads";
import type { EditState } from "./actions";
import { readForm } from "./form-data";
import { mediaInUse } from "./media-usage";
import { siteFields } from "./site-fields";

export type UploadState = { status: "idle" } | { status: "done"; message: string } | { status: "error"; message: string };

async function readFile(form: FormData, name: string) {
  const file = form.get(name);
  if (!(file instanceof File)) return { bytes: new Uint8Array(), fileName: "" };
  return { bytes: new Uint8Array(await file.arrayBuffer()), fileName: file.name };
}

function contentChanged() {
  updateTag(CONTENT_TAG);
  forgetProjectSlugs();
}

async function siteRow() {
  const [row] = await db.select().from(siteSettings).where(eq(siteSettings.id, "site"));
  if (!row) throw new Error("Site settings are missing. Run npm run db:seed.");
  return row;
}

async function removeIfUnused(id: string | null | undefined) {
  if (!id || (await mediaInUse()).has(id)) return;
  const [row] = await db.select().from(media).where(eq(media.id, id));
  if (!row) return;
  await db.delete(media).where(eq(media.id, id));
  await deleteUploadFile(row.storageKey);
}

// ---- Home and About -------------------------------------------------------

export async function saveSite(_previous: EditState, form: FormData): Promise<EditState> {
  await requireAdmin();
  const row = await siteRow();
  const { data, errors } = readForm(siteFields, SiteSettingsData, form, row.draft);
  if (!data) {
    const values = Object.fromEntries([...form.keys()].filter((key) => !key.startsWith("$ACTION") && key !== "intent").map((key) => [key, String(form.get(key))]));
    return { status: "invalid", errors, message: "Check the highlighted fields.", values };
  }
  const publish = form.get("intent") === "publish";
  const site = data as SiteSettingsData;
  await db
    .update(siteSettings)
    .set({ draft: site, ...(publish ? { published: site, publishedAt: new Date() } : {}) })
    .where(eq(siteSettings.id, "site"));
  if (publish) contentChanged();
  refresh();
  return { status: "saved", message: publish ? "Published." : "Draft saved." };
}

export async function publishSite() {
  await requireAdmin();
  const row = await siteRow();
  await db.update(siteSettings).set({ published: row.draft, publishedAt: new Date() }).where(eq(siteSettings.id, "site"));
  contentChanged();
  refresh();
}

/** Throws away unpublished Home and About changes. */
export async function discardSiteDraft() {
  await requireAdmin();
  const row = await siteRow();
  if (row.published) await db.update(siteSettings).set({ draft: row.published }).where(eq(siteSettings.id, "site"));
  refresh();
}

/** A new portrait goes into the draft; it shows on the site once Home and About is published. */
export async function uploadPortrait(_previous: UploadState, form: FormData): Promise<UploadState> {
  await requireAdmin();
  const { bytes, fileName } = await readFile(form, "portrait");
  const check = checkUpload(bytes, "image");
  if (!check.ok) return { status: "error", message: check.error };
  const row = await siteRow();
  const saved = await saveUpload({
    bytes,
    fileName: fileName || `portrait${extensionFor[check.mimeType]}`,
    mimeType: check.mimeType,
    kind: "image",
    altText: row.draft.portraitAlt,
  });
  const previous = row.draft.portraitMediaId;
  await db.update(siteSettings).set({ draft: { ...row.draft, portraitMediaId: saved.id } }).where(eq(siteSettings.id, "site"));
  await removeIfUnused(previous);
  refresh();
  return { status: "done", message: "New portrait saved to the draft. Publish Home and About to show it." };
}

// ---- Logo and site icon (part of the Home and About draft) ----------------

type BrandingField = "logoMediaId" | "faviconMediaId";

async function uploadBrandingImage(field: BrandingField, form: FormData, name: string): Promise<UploadState> {
  await requireAdmin();
  const { bytes, fileName } = await readFile(form, name);
  const check = checkUpload(bytes, "image");
  if (!check.ok) return { status: "error", message: check.error };
  const row = await siteRow();
  const saved = await saveUpload({
    bytes,
    fileName: fileName || `${name}${extensionFor[check.mimeType]}`,
    mimeType: check.mimeType,
    kind: "image",
    altText: "",
  });
  const previous = row.draft[field];
  await db.update(siteSettings).set({ draft: { ...row.draft, [field]: saved.id } }).where(eq(siteSettings.id, "site"));
  await removeIfUnused(previous);
  refresh();
  return { status: "done", message: `New ${name} saved to the draft. Publish Home and About to show it.` };
}

async function removeBrandingImage(field: BrandingField) {
  await requireAdmin();
  const row = await siteRow();
  const previous = row.draft[field];
  await db.update(siteSettings).set({ draft: { ...row.draft, [field]: null } }).where(eq(siteSettings.id, "site"));
  await removeIfUnused(previous);
  refresh();
}

/** A logo image replaces the logo text at the top left once Home and About is published. */
export async function uploadLogo(_previous: UploadState, form: FormData): Promise<UploadState> {
  return uploadBrandingImage("logoMediaId", form, "logo");
}

export async function removeLogo() {
  await removeBrandingImage("logoMediaId");
}

/** The browser tab's icon, used once Home and About is published. */
export async function uploadFavicon(_previous: UploadState, form: FormData): Promise<UploadState> {
  return uploadBrandingImage("faviconMediaId", form, "icon");
}

export async function removeFavicon() {
  await removeBrandingImage("faviconMediaId");
}

// ---- CV (live as soon as it is uploaded) -----------------------------------

export async function uploadCv(_previous: UploadState, form: FormData): Promise<UploadState> {
  await requireAdmin();
  const { bytes } = await readFile(form, "cv");
  const check = checkUpload(bytes, "cv");
  if (!check.ok) return { status: "error", message: check.error };
  const saved = await saveUpload({ bytes, fileName: "Hani-Fayed-CV.pdf", mimeType: check.mimeType, kind: "cv" });
  const row = await siteRow();
  const old = [row.draft.cvMediaId, row.published?.cvMediaId];
  await db
    .update(siteSettings)
    .set({
      draft: { ...row.draft, cvMediaId: saved.id },
      ...(row.published ? { published: { ...row.published, cvMediaId: saved.id } } : {}),
    })
    .where(eq(siteSettings.id, "site"));
  for (const id of old) await removeIfUnused(id);
  contentChanged();
  refresh();
  return { status: "done", message: "New CV uploaded. It's live now." };
}

export async function removeCv() {
  await requireAdmin();
  const row = await siteRow();
  const old = [row.draft.cvMediaId, row.published?.cvMediaId];
  await db
    .update(siteSettings)
    .set({
      draft: { ...row.draft, cvMediaId: null },
      ...(row.published ? { published: { ...row.published, cvMediaId: null } } : {}),
    })
    .where(eq(siteSettings.id, "site"));
  for (const id of old) await removeIfUnused(id);
  contentChanged();
  refresh();
}

// ---- Project images (part of the project's draft) ----------------------------

export async function addProjectImage(projectId: string, _previous: UploadState, form: FormData): Promise<UploadState> {
  await requireAdmin();
  const alt = String(form.get("alt") ?? "").trim();
  const { bytes, fileName } = await readFile(form, "image");
  const check = checkUpload(bytes, "image");
  if (!check.ok) return { status: "error", message: check.error };
  if (!alt) return { status: "error", message: "Describe the image for people who can't see it." };
  const [row] = await db.select().from(projects).where(eq(projects.id, projectId));
  if (!row) return { status: "error", message: "This project no longer exists." };
  const saved = await saveUpload({
    bytes,
    fileName: fileName || `image${extensionFor[check.mimeType]}`,
    mimeType: check.mimeType,
    kind: "image",
    altText: alt,
  });
  const draft: ProjectData = { ...row.draft, images: [...row.draft.images, { mediaId: saved.id, alt }] };
  await db.update(projects).set({ draft }).where(eq(projects.id, projectId));
  refresh();
  return { status: "done", message: "Image added to the draft." };
}

export async function removeProjectImage(projectId: string, mediaId: string) {
  await requireAdmin();
  const [row] = await db.select().from(projects).where(eq(projects.id, projectId));
  if (!row) return;
  const draft: ProjectData = { ...row.draft, images: row.draft.images.filter((image) => image.mediaId !== mediaId) };
  await db.update(projects).set({ draft }).where(eq(projects.id, projectId));
  await removeIfUnused(mediaId);
  refresh();
}

/** Uploads an image to the library, to be added to projects later. */
export async function uploadLibraryImage(_previous: UploadState, form: FormData): Promise<UploadState> {
  await requireAdmin();
  const alt = String(form.get("alt") ?? "").trim();
  const { bytes, fileName } = await readFile(form, "image");
  const check = checkUpload(bytes, "image");
  if (!check.ok) return { status: "error", message: check.error };
  if (!alt) return { status: "error", message: "Describe the image for people who can't see it." };
  await saveUpload({ bytes, fileName: fileName || `image${extensionFor[check.mimeType]}`, mimeType: check.mimeType, kind: "image", altText: alt });
  refresh();
  return { status: "done", message: "Image added to the library." };
}

/** Adds an image from the library to a project's draft, with the library description. */
export async function attachLibraryImage(projectId: string, mediaId: string) {
  await requireAdmin();
  const [[row], [file]] = await Promise.all([
    db.select().from(projects).where(eq(projects.id, projectId)),
    db.select().from(media).where(eq(media.id, mediaId)),
  ]);
  if (!row || !file || file.kind !== "image") return;
  if (row.draft.images.some((image) => image.mediaId === mediaId)) return;
  const draft: ProjectData = { ...row.draft, images: [...row.draft.images, { mediaId, alt: file.altText }] };
  await db.update(projects).set({ draft }).where(eq(projects.id, projectId));
  refresh();
}

/** Saves a new order for a project's images (media ids, first to last). */
export async function reorderProjectImages(projectId: string, mediaIds: string[]) {
  await requireAdmin();
  const [row] = await db.select().from(projects).where(eq(projects.id, projectId));
  if (!row) return;
  const byId = new Map(row.draft.images.map((image) => [image.mediaId, image]));
  if (mediaIds.length !== byId.size || !mediaIds.every((id) => byId.has(id))) throw new Error("The images changed; reload and try again.");
  const draft: ProjectData = { ...row.draft, images: mediaIds.map((id) => byId.get(id)!) };
  await db.update(projects).set({ draft }).where(eq(projects.id, projectId));
}

/** A skill's own logo goes into its draft and wins over the built-in one. */
export async function uploadSkillLogo(skillId: string, _previous: UploadState, form: FormData): Promise<UploadState> {
  await requireAdmin();
  const { bytes, fileName } = await readFile(form, "logo");
  const check = checkUpload(bytes, "image");
  if (!check.ok) return { status: "error", message: check.error };
  const [row] = await db.select().from(skills).where(eq(skills.id, skillId));
  if (!row) return { status: "error", message: "This skill no longer exists." };
  const saved = await saveUpload({ bytes, fileName: fileName || `logo${extensionFor[check.mimeType]}`, mimeType: check.mimeType, kind: "image", altText: `${row.draft.name} logo` });
  const previous = row.draft.logoMediaId;
  await db.update(skills).set({ draft: { ...row.draft, logoMediaId: saved.id } }).where(eq(skills.id, skillId));
  await removeIfUnused(previous);
  refresh();
  return { status: "done", message: "Logo saved to the draft. Publish the skill to show it." };
}

export async function removeSkillLogo(skillId: string) {
  await requireAdmin();
  const [row] = await db.select().from(skills).where(eq(skills.id, skillId));
  if (!row) return;
  const previous = row.draft.logoMediaId;
  await db.update(skills).set({ draft: { ...row.draft, logoMediaId: null } }).where(eq(skills.id, skillId));
  await removeIfUnused(previous);
  refresh();
}

/** A picture of a certificate goes into the certification's draft. */
export async function uploadCertificationImage(certificationId: string, _previous: UploadState, form: FormData): Promise<UploadState> {
  await requireAdmin();
  const { bytes, fileName } = await readFile(form, "image");
  const check = checkUpload(bytes, "image");
  if (!check.ok) return { status: "error", message: check.error };
  const [row] = await db.select().from(certifications).where(eq(certifications.id, certificationId));
  if (!row) return { status: "error", message: "This certification no longer exists." };
  const saved = await saveUpload({ bytes, fileName: fileName || `certificate${extensionFor[check.mimeType]}`, mimeType: check.mimeType, kind: "image", altText: `${row.draft.name} certificate` });
  const previous = row.draft.imageMediaId;
  await db.update(certifications).set({ draft: { ...row.draft, imageMediaId: saved.id } }).where(eq(certifications.id, certificationId));
  await removeIfUnused(previous);
  refresh();
  return { status: "done", message: "Image saved to the draft. Publish the certification to show it." };
}

export async function removeCertificationImage(certificationId: string) {
  await requireAdmin();
  const [row] = await db.select().from(certifications).where(eq(certifications.id, certificationId));
  if (!row) return;
  const previous = row.draft.imageMediaId;
  await db.update(certifications).set({ draft: { ...row.draft, imageMediaId: null } }).where(eq(certifications.id, certificationId));
  await removeIfUnused(previous);
  refresh();
}

/** Deletes an uploaded image that nothing uses any more. */
export async function deleteUnusedImage(mediaId: string) {
  await requireAdmin();
  await removeIfUnused(mediaId);
  refresh();
}

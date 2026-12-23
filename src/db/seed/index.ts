// npm run db:seed [-- --force]
// Loads the CV content as starting data (both draft and published).
// Refuses if content already exists, unless --force is given; --force replaces
// content and media only, never the admin account, messages or test runs.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

async function main() {
  const force = process.argv.includes("--force");
  const { db, pool } = await import("@/db/client");
  const schema = await import("@/db/schema");
  const { getEnv } = await import("@/lib/env");
  const { saveUpload, deleteUploadFile } = await import("@/lib/uploads");
  const { cvContent, seedFiles } = await import("./cv-content");

  try {
    const existing = await db.select({ id: schema.siteSettings.id }).from(schema.siteSettings);
    if (existing.length > 0 && !force) {
      console.error("Content already exists. Nothing was changed. Run `npm run db:seed -- --force` to replace it.");
      process.exitCode = 1;
      return;
    }

    if (force) {
      const oldMedia = await db.select({ storageKey: schema.media.storageKey }).from(schema.media);
      for (const table of [
        schema.experiences,
        schema.projects,
        schema.skills,
        schema.certifications,
        schema.education,
        schema.languages,
        schema.siteSettings,
        schema.media,
      ]) {
        await db.delete(table);
      }
      for (const { storageKey } of oldMedia) await deleteUploadFile(storageKey);
    }

    // Copy the CV and photos in, when a folder with them is configured.
    const assetsDir = getEnv().SEED_ASSETS_DIR;
    const load = async (fileName: string) => readFile(join(assetsDir!, fileName));
    let cvMediaId: string | null = null;
    let portraitMediaId: string | null = null;
    const projects = structuredClone(cvContent.projects);

    if (assetsDir) {
      const cv = await saveUpload({ ...seedFiles.cv, kind: "cv", bytes: await load(seedFiles.cv.fileName) });
      cvMediaId = cv.id;
      const portrait = await saveUpload({
        ...seedFiles.portrait,
        kind: "image",
        altText: cvContent.site.portraitAlt,
        bytes: await load(seedFiles.portrait.fileName),
      });
      portraitMediaId = portrait.id;
      const robot = projects.find((project) => project.data.slug === "we-rescue-robot")!;
      for (const image of seedFiles.robotImages) {
        const saved = await saveUpload({
          fileName: image.fileName,
          mimeType: image.mimeType,
          kind: "image",
          altText: image.alt,
          bytes: await load(image.fileName),
        });
        robot.data.images.push({ mediaId: saved.id, alt: image.alt });
      }
    } else {
      console.warn("SEED_ASSETS_DIR is not set: loading text only, without the CV file or photos.");
    }

    const now = new Date();
    const rows = <T>(items: { id: string; data: T }[]) =>
      items.map((item, position) => ({
        id: item.id,
        position,
        draft: item.data,
        published: item.data,
        publishedAt: now,
      }));

    await db.transaction(async (tx) => {
      await tx.insert(schema.experiences).values(rows(cvContent.experiences));
      await tx
        .insert(schema.projects)
        .values(rows(projects).map((row) => ({ ...row, slug: row.draft.slug })));
      await tx.insert(schema.skills).values(rows(cvContent.skills));
      await tx.insert(schema.certifications).values(rows(cvContent.certifications));
      await tx.insert(schema.education).values(rows(cvContent.education));
      await tx.insert(schema.languages).values(rows(cvContent.languages));
      const site = { ...cvContent.site, cvMediaId, portraitMediaId };
      await tx.insert(schema.siteSettings).values({
        id: "site",
        position: 0,
        draft: site,
        published: site,
        publishedAt: now,
      });
    });

    console.log(
      `Loaded ${cvContent.experiences.length} jobs, ${projects.length} projects, ${cvContent.skills.length} skills, ` +
        `${cvContent.certifications.length} certifications${assetsDir ? ", the CV file and 3 photos" : ""}.`,
    );
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

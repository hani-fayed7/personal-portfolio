import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { deleteUnusedImage, removeCv, uploadCv, uploadLibraryImage } from "@/admin/file-actions";
import { mediaInUse } from "@/admin/media-usage";
import { getSiteSettingsRow } from "@/admin/queries";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { UploadForm } from "@/components/admin/UploadForm";
import { db } from "@/db/client";
import { media } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-guard";

// Every dashboard page waits for the login check, so navigations here can't be instant (on purpose).
export const instant = false;

export const metadata: Metadata = { title: "Files" };

const size = (bytes: number) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`);

export default async function FilesPage() {
  await requireAdmin();
  const [row, files, used] = await Promise.all([
    getSiteSettingsRow(),
    db.select().from(media).orderBy(desc(media.createdAt)),
    mediaInUse(),
  ]);
  const cvId = row?.published?.cvMediaId ?? row?.draft.cvMediaId ?? null;
  const cv = files.find((file) => file.id === cvId);
  const images = files.filter((file) => file.kind === "image");

  return (
    <>
      <h1 className="text-3xl font-bold">Files</h1>

      <section aria-labelledby="cv-title" className="mt-8 max-w-2xl">
        <h2 id="cv-title" className="text-xl font-bold">
          CV
        </h2>
        {cv ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <a href="/cv" className="text-accent underline underline-offset-4">
              Hani-Fayed-CV.pdf
            </a>
            <span className="text-sm text-muted">
              {size(cv.sizeBytes)}, uploaded {cv.createdAt.toISOString().slice(0, 10)}
            </span>
            <ConfirmDelete action={removeCv} what="the CV" verb="Remove" label="Remove CV" note="The Download CV button will be hidden until you upload a new CV." />
          </div>
        ) : (
          <p className="mt-2 text-ink-2">No CV uploaded. The Download CV button is hidden.</p>
        )}
        <p className="mt-4 text-sm text-ink-2">A new CV replaces the current one and is live as soon as it&apos;s uploaded.</p>
        <UploadForm action={uploadCv} fileName="cv" fileLabel="New CV (PDF, up to 5 MB)" accept="application/pdf" button="Upload CV" />
      </section>

      <section aria-labelledby="images-title" className="mt-12 border-t border-grid pt-8">
        <h2 id="images-title" className="text-xl font-bold">
          Image library
        </h2>
        <p className="mt-2 text-sm text-ink-2">Upload images here, then add them to projects from each project&apos;s page. Images nothing uses can be deleted.</p>
        <div className="max-w-2xl">
          <UploadForm
            action={uploadLibraryImage}
            fileName="image"
            fileLabel="New image (JPEG, PNG or WebP, up to 5 MB)"
            accept="image/jpeg,image/png,image/webp"
            altLabel="Description for screen readers"
            button="Upload image"
          />
        </div>
        {images.length === 0 ? (
          <p className="mt-6 text-ink-2">No images uploaded yet.</p>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((image) => (
              <li key={image.id} className="rounded border border-grid p-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- dashboard thumbnail */}
                <img src={`/admin/media/${image.id}`} alt={image.altText} className="aspect-[4/3] w-full rounded object-cover" />
                <p className="mt-2 truncate text-sm">{image.fileName}</p>
                <p className="text-xs text-muted">
                  {size(image.sizeBytes)}, {used.has(image.id) ? "in use" : "not used"}
                </p>
                {used.has(image.id) ? null : (
                  <div className="mt-2">
                    <ConfirmDelete action={deleteUnusedImage.bind(null, image.id)} what={`“${image.fileName}”`} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

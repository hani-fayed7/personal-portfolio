import { addProjectImage, removeProjectImage } from "@/admin/file-actions";
import { UploadForm } from "./UploadForm";

type Image = { mediaId: string; alt: string };

/** The images in a project's draft: add (with a description) or remove. */
export function ProjectImagesSection({ projectId, images }: { projectId: string; images: Image[] }) {
  return (
    <section aria-labelledby="images-title" className="mt-12 max-w-2xl border-t border-grid pt-8">
      <h2 id="images-title" className="text-xl font-bold">
        Images
      </h2>
      <p className="mt-1 text-sm text-ink-2">Changes here are part of the draft. Publish the project to show them.</p>
      {images.length ? (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {images.map((image) => (
            <li key={image.mediaId} className="rounded border border-grid p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- dashboard thumbnail of a draft image */}
              <img src={`/admin/media/${image.mediaId}`} alt={image.alt} className="aspect-[4/3] w-full rounded object-cover" />
              <p className="mt-2 text-sm text-ink-2">{image.alt}</p>
              <form action={removeProjectImage.bind(null, projectId, image.mediaId)} className="mt-2">
                <button type="submit" className="inline-flex min-h-11 items-center rounded border border-ink/25 px-4 text-sm">
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-ink-2">No images yet.</p>
      )}
      <UploadForm
        action={addProjectImage.bind(null, projectId)}
        fileName="image"
        fileLabel="Image (JPEG, PNG or WebP, up to 5 MB)"
        accept="image/jpeg,image/png,image/webp"
        altLabel="Description for screen readers"
        button="Add image"
      />
    </section>
  );
}

import { addProjectImage, attachLibraryImage, removeProjectImage, reorderProjectImages } from "@/admin/file-actions";
import { button } from "@/components/ui/styles";
import { SortableList } from "./SortableList";
import { UploadForm } from "./UploadForm";

type Image = { mediaId: string; alt: string };
type LibraryImage = { id: string; altText: string; fileName: string };

/** A project's images: reorder by dragging, add from the library or upload new, remove. */
export function ProjectImagesSection({ projectId, images, library }: { projectId: string; images: Image[]; library: LibraryImage[] }) {
  const attached = new Set(images.map((image) => image.mediaId));
  const available = library.filter((image) => !attached.has(image.id));

  return (
    <section aria-labelledby="images-title" className="mt-8 max-w-3xl rounded-2xl border border-ink/10 bg-grid/30 p-5 sm:p-6">
      <h2 id="images-title" className="text-xl font-bold">
        Images
      </h2>
      <p className="mt-1 text-sm text-ink-2">Shown on the project&apos;s page in this order. Changes are part of the draft: publish the project to show them.</p>

      {images.length ? (
        <SortableList
          ariaLabel="Project images"
          layout="grid"
          onReorder={reorderProjectImages.bind(null, projectId)}
          className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          items={images.map((image) => ({
            id: image.mediaId,
            label: image.alt,
            content: (
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element -- dashboard thumbnail of a draft image */}
                <img src={`/admin/media/${image.mediaId}`} alt={image.alt} className="aspect-[4/3] w-full rounded-md object-cover" />
                <p className="mt-2 line-clamp-2 text-sm text-ink-2">{image.alt}</p>
                <form action={removeProjectImage.bind(null, projectId, image.mediaId)} className="mt-2">
                  <button type="submit" className={button.secondary}>
                    Remove
                  </button>
                </form>
              </div>
            ),
          }))}
        />
      ) : (
        <p className="mt-4 text-ink-2">No images yet. Add one from the library or upload a new one.</p>
      )}

      {available.length ? (
        <div className="mt-6">
          <h3 className="text-sm font-medium">Add from the library</h3>
          <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {available.map((image) => (
              <li key={image.id}>
                <form action={attachLibraryImage.bind(null, projectId, image.id)}>
                  <button
                    type="submit"
                    aria-label={`Add from library: ${image.altText || image.fileName}`}
                    className="block w-full overflow-hidden rounded-md ring-accent transition hover:ring-2 focus-visible:ring-2 focus-visible:outline-none"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- dashboard thumbnail */}
                    <img src={`/admin/media/${image.id}`} alt="" className="aspect-square w-full object-cover" />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-6 border-t border-ink/10 pt-4">
        <UploadForm
          action={addProjectImage.bind(null, projectId)}
          fileName="image"
          fileLabel="Upload a new image (JPEG, PNG or WebP, up to 5 MB)"
          accept="image/jpeg,image/png,image/webp"
          altLabel="Description for screen readers"
          button="Add image"
        />
      </div>
    </section>
  );
}

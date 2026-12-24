import { draftMode } from "next/headers";
import { ExitPreviewLink } from "./ExitPreviewLink";

/** Shown on public pages only while the admin previews drafts. */
export async function PreviewBar() {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return null;
  return (
    <section aria-label="Preview" className="sticky top-0 z-40 bg-accent text-paper">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-2 text-sm md:px-10">
        <p>Previewing drafts. Visitors don&apos;t see unpublished changes.</p>
        <ExitPreviewLink />
      </div>
    </section>
  );
}

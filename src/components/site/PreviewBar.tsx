import { draftMode } from "next/headers";
import { ExitPreviewLink } from "./ExitPreviewLink";

/** Shown on public pages only while the admin previews drafts. */
export async function PreviewBar() {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return null;
  return (
    <section aria-label="Preview" className="bg-accent text-paper">
      <div className="flex items-center justify-between gap-3 px-(--edge) py-1 text-sm">
        <p>Previewing drafts. Visitors don&apos;t see unpublished changes.</p>
        <ExitPreviewLink />
      </div>
    </section>
  );
}

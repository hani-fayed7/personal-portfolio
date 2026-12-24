import type { Metadata } from "next";
import { discardSiteDraft, publishSite, saveSite, uploadPortrait } from "@/admin/file-actions";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { getSiteSettingsRow } from "@/admin/queries";
import { siteFields } from "@/admin/site-fields";
import { itemStatus } from "@/admin/status";
import { ItemForm } from "@/components/admin/ItemForm";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { UploadForm } from "@/components/admin/UploadForm";
import { requireAdmin } from "@/lib/admin-guard";
import { button } from "@/components/ui/styles";

// Every dashboard page waits for the login check, so navigations here can't be instant (on purpose).
export const instant = false;

export const metadata: Metadata = { title: "Home and About" };

export default async function SitePage() {
  await requireAdmin();
  const row = await getSiteSettingsRow();
  if (!row) return <p>Site settings are missing. Run npm run db:seed.</p>;
  const status = itemStatus(row.draft, row.published);

  return (
    <>
      <h1 className="text-3xl font-bold">Home and About</h1>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <StatusBadge status={status} />
        {status === "Unpublished changes" ? (
          <form action={publishSite}>
            <button type="submit" className={button.secondary}>
              Publish the saved draft
            </button>
          </form>
        ) : null}
        {status === "Unpublished changes" ? (
          <ConfirmDelete
            action={discardSiteDraft}
            what="the Home and About draft"
            verb="Discard"
            label="Discard draft"
            note="Your unpublished changes will be lost. The published version stays as it is."
          />
        ) : null}
        {/* A plain link on purpose: /admin/preview is a route that turns preview on, so it must not be prefetched. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/admin/preview?path=%2F&from=%2Fadmin%2Fsite" className={button.secondary}>
          Preview
        </a>
      </div>
      <ItemForm action={saveSite} fields={siteFields} values={row.draft} />

      <section aria-labelledby="portrait-title" className="mt-12 max-w-2xl border-t border-grid pt-8">
        <h2 id="portrait-title" className="text-xl font-bold">
          Portrait
        </h2>
        {row.draft.portraitMediaId ? (
          // eslint-disable-next-line @next/next/no-img-element -- dashboard thumbnail of a private draft file
          <img src={`/admin/media/${row.draft.portraitMediaId}`} alt={row.draft.portraitAlt} className="mt-4 size-40 rounded object-cover" />
        ) : (
          <p className="mt-2 text-ink-2">No portrait yet.</p>
        )}
        <UploadForm action={uploadPortrait} fileName="portrait" fileLabel="New portrait (JPEG, PNG or WebP, up to 5 MB)" accept="image/jpeg,image/png,image/webp" button="Upload portrait" />
      </section>
    </>
  );
}

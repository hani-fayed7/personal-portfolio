import { removeCertificationImage, uploadCertificationImage } from "@/admin/file-actions";
import { button } from "@/components/ui/styles";
import { UploadForm } from "./UploadForm";

/** An optional picture of the certificate, shown on its slide in the site's carousel. */
export function CertificationImageSection({ certificationId, name, imageMediaId }: { certificationId: string; name: string; imageMediaId: string | null }) {
  return (
    <section aria-labelledby="cert-image-title" className="mt-8 max-w-2xl rounded-2xl border border-ink/10 bg-grid/30 p-5 sm:p-6">
      <h2 id="cert-image-title" className="text-xl font-bold">
        Certificate image
      </h2>
      <p className="mt-1 text-sm text-ink-2">Optional. Shown on the certification&apos;s slide; part of the draft.</p>
      {imageMediaId ? (
        <div className="mt-4 flex flex-wrap items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- dashboard thumbnail of a draft image */}
          <img src={`/admin/media/${imageMediaId}`} alt={`${name} certificate`} className="h-28 rounded border border-grid object-contain" />
          <form action={removeCertificationImage.bind(null, certificationId)}>
            <button type="submit" className={button.secondary}>
              Remove image
            </button>
          </form>
        </div>
      ) : null}
      <UploadForm
        action={uploadCertificationImage.bind(null, certificationId)}
        fileName="image"
        fileLabel="Certificate image (JPEG, PNG or WebP, up to 5 MB)"
        accept="image/jpeg,image/png,image/webp"
        button="Upload image"
      />
    </section>
  );
}

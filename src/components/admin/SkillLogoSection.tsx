import { removeSkillLogo, uploadSkillLogo } from "@/admin/file-actions";
import { button } from "@/components/ui/styles";
import { UploadForm } from "./UploadForm";

/** Upload a logo for a skill whose logo isn't built in. */
export function SkillLogoSection({ skillId, name, logoMediaId }: { skillId: string; name: string; logoMediaId: string | null }) {
  return (
    <section aria-labelledby="own-logo-title" className="mt-8 max-w-2xl rounded-2xl border border-ink/10 bg-grid/30 p-5 sm:p-6">
      <h2 id="own-logo-title" className="text-xl font-bold">
        Your own logo
      </h2>
      <p className="mt-1 text-sm text-ink-2">For a tool without a built-in logo. It replaces the logo chosen below, and is part of the draft.</p>
      {logoMediaId ? (
        <div className="mt-4 flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- dashboard thumbnail of a draft image */}
          <img src={`/admin/media/${logoMediaId}`} alt={`Current logo for ${name}`} className="size-12 rounded border border-grid object-contain p-1" />
          <form action={removeSkillLogo.bind(null, skillId)}>
            <button type="submit" className={button.secondary}>
              Remove uploaded logo
            </button>
          </form>
        </div>
      ) : null}
      <UploadForm
        action={uploadSkillLogo.bind(null, skillId)}
        fileName="logo"
        fileLabel="Logo image (PNG, JPEG or WebP, up to 5 MB)"
        accept="image/png,image/jpeg,image/webp"
        button="Upload logo"
      />
    </section>
  );
}

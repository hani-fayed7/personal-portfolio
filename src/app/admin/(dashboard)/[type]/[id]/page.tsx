import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteItem, discardDraft, publishItem, saveItem, unpublishItem } from "@/admin/actions";
import { getItem, libraryImages, skillLinkOptions } from "@/admin/queries";
import { definition, isContentType } from "@/admin/registry";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { ItemForm } from "@/components/admin/ItemForm";
import { Notice } from "@/components/admin/Notice";
import { ProjectImagesSection } from "@/components/admin/ProjectImagesSection";
import { CertificationImageSection } from "@/components/admin/CertificationImageSection";
import { SkillLogoSection } from "@/components/admin/SkillLogoSection";
import { brandMarks } from "@/components/icons/brand-marks";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { requireAdmin } from "@/lib/admin-guard";
import { button, textLink } from "@/components/ui/styles";

// Every dashboard page waits for the login check, so navigations here can't be instant (on purpose).
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/admin/[type]/[id]">): Promise<Metadata> {
  const { type } = await params;
  return { title: isContentType(type) ? `Edit ${definition(type).singular}` : "Not found" };
}

export default async function EditItemPage({ params, searchParams }: PageProps<"/admin/[type]/[id]">) {
  await requireAdmin();
  const { type, id } = await params;
  if (!isContentType(type)) notFound();
  const item = await getItem(type, id);
  if (!item) notFound();
  const def = definition(type);
  const options = type === "skills" ? await skillLinkOptions() : undefined;
  const previewPath = def.publicPath(item.draft);
  // Skills loaded from the CV have no logo choice yet: show the logo that matches their name.
  const name = String(item.draft.name ?? "");
  const formValues =
    type === "skills" && item.draft.builtinLogo === undefined
      ? { ...item.draft, builtinLogo: brandMarks[name] || name === "Jam" ? name : "" }
      : item.draft;

  return (
    <>
      <Link href={`/admin/${type}`} className={`text-sm text-ink-2 underline ${textLink}`}>
        {def.label}
      </Link>
      <h1 className="mt-3 text-3xl font-bold">{item.title}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <StatusBadge status={item.status} />
        {item.status === "Unpublished changes" ? (
          <form action={publishItem.bind(null, type, id)}>
            <button type="submit" className={button.secondary}>
              Publish the saved draft
            </button>
          </form>
        ) : null}
        {item.status === "Unpublished changes" ? (
          <ConfirmDelete
            action={discardDraft.bind(null, type, id)}
            what={`the draft of “${item.title}”`}
            verb="Discard"
            label="Discard draft"
            note="Your unpublished changes will be lost. The published version stays as it is."
          />
        ) : null}
        {item.published ? (
          <form action={unpublishItem.bind(null, type, id)}>
            <button type="submit" className={button.secondary}>
              Unpublish
            </button>
          </form>
        ) : null}
        <a
          href={`/admin/preview?path=${encodeURIComponent(previewPath)}&from=${encodeURIComponent(`/admin/${type}/${id}`)}`}
          className={button.secondary}
        >
          Preview
        </a>
        <ConfirmDelete action={deleteItem.bind(null, type, id)} what={`“${item.title}”`} />
      </div>
      <Notice searchParams={searchParams} />
      {type === "projects" ? (
        <ProjectImagesSection
          projectId={id}
          images={(item.draft.images as { mediaId: string; alt: string }[]) ?? []}
          library={await libraryImages()}
        />
      ) : null}
      {type === "skills" ? (
        <SkillLogoSection skillId={id} name={String(item.draft.name)} logoMediaId={(item.draft.logoMediaId as string | null | undefined) ?? null} />
      ) : null}
      {type === "certifications" ? (
        <CertificationImageSection
          certificationId={id}
          name={String(item.draft.name)}
          imageMediaId={(item.draft.imageMediaId as string | null | undefined) ?? null}
        />
      ) : null}
      <ItemForm action={saveItem.bind(null, type, id)} fields={def.fields} values={formValues} options={options} />
    </>
  );
}

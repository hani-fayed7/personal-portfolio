import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteItem, publishItem, saveItem, unpublishItem } from "@/admin/actions";
import { getItem, skillLinkOptions } from "@/admin/queries";
import { definition, isContentType } from "@/admin/registry";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { ItemForm } from "@/components/admin/ItemForm";
import { Notice } from "@/components/admin/Notice";
import { ProjectImagesSection } from "@/components/admin/ProjectImagesSection";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { requireAdmin } from "@/lib/admin-guard";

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

  return (
    <>
      <Link href={`/admin/${type}`} className="text-sm text-ink-2 underline underline-offset-4">
        {def.label}
      </Link>
      <h1 className="mt-3 text-3xl font-bold">{item.title}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <StatusBadge status={item.status} />
        {item.status === "Unpublished changes" ? (
          <form action={publishItem.bind(null, type, id)}>
            <button type="submit" className="inline-flex min-h-11 items-center rounded border border-ink/25 px-4 text-sm">
              Publish the saved draft
            </button>
          </form>
        ) : null}
        {item.published ? (
          <form action={unpublishItem.bind(null, type, id)}>
            <button type="submit" className="inline-flex min-h-11 items-center rounded border border-ink/25 px-4 text-sm">
              Unpublish
            </button>
          </form>
        ) : null}
        <a
          href={`/admin/preview?path=${encodeURIComponent(previewPath)}`}
          className="inline-flex min-h-11 items-center rounded border border-ink/25 px-4 text-sm"
        >
          Preview
        </a>
        <ConfirmDelete action={deleteItem.bind(null, type, id)} what={`“${item.title}”`} />
      </div>
      <Notice searchParams={searchParams} />
      <ItemForm action={saveItem.bind(null, type, id)} fields={def.fields} values={item.draft} options={options} />
      {type === "projects" ? (
        <ProjectImagesSection projectId={id} images={(item.draft.images as { mediaId: string; alt: string }[]) ?? []} />
      ) : null}
    </>
  );
}

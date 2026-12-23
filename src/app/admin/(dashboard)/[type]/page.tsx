import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { moveItem } from "@/admin/actions";
import { listItems } from "@/admin/queries";
import { definition, isContentType } from "@/admin/registry";
import { Notice } from "@/components/admin/Notice";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { requireAdmin } from "@/lib/admin-guard";

export async function generateMetadata({ params }: PageProps<"/admin/[type]">): Promise<Metadata> {
  const { type } = await params;
  return { title: isContentType(type) ? definition(type).label : "Not found" };
}

export default async function ListPage({ params, searchParams }: PageProps<"/admin/[type]">) {
  await requireAdmin();
  const { type } = await params;
  if (!isContentType(type)) notFound();
  const def = definition(type);
  const items = await listItems(type);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">{def.label}</h1>
        <Link href={`/admin/${type}/new`} className="inline-flex min-h-11 items-center rounded bg-ink px-5 font-medium text-paper">
          Add a {def.singular}
        </Link>
      </div>
      <Notice searchParams={searchParams} />
      {items.length === 0 ? (
        <p className="mt-8 text-ink-2">Nothing here yet. Add the first {def.singular}.</p>
      ) : (
        <ol className="mt-8 divide-y divide-grid border-y border-grid">
          {items.map((item, index) => (
            <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 flex-1 basis-60">
                <Link href={`/admin/${type}/${item.id}`} className="font-medium underline-offset-4 hover:underline">
                  {item.title}
                </Link>
                <div className="mt-1">
                  <StatusBadge status={item.status} />
                </div>
              </div>
              <div className="flex gap-1">
                <form action={moveItem.bind(null, type, item.id, "up")}>
                  <button
                    type="submit"
                    disabled={index === 0}
                    aria-label={`Move ${item.title} up`}
                    className="grid size-11 place-items-center rounded border border-ink/20 disabled:opacity-30"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg>
                  </button>
                </form>
                <form action={moveItem.bind(null, type, item.id, "down")}>
                  <button
                    type="submit"
                    disabled={index === items.length - 1}
                    aria-label={`Move ${item.title} down`}
                    className="grid size-11 place-items-center rounded border border-ink/20 disabled:opacity-30"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

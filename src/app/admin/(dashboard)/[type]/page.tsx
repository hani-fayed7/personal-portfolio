import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { reorderItems, reorderSome } from "@/admin/actions";
import type { AdminItem } from "@/admin/queries";
import { listItems } from "@/admin/queries";
import { definition, isContentType, type ContentType } from "@/admin/registry";
import { Notice } from "@/components/admin/Notice";
import { SortableList } from "@/components/admin/SortableList";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { button } from "@/components/ui/styles";
import { requireAdmin } from "@/lib/admin-guard";

// Every dashboard page waits for the login check, so navigations here can't be instant (on purpose).
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/admin/[type]">): Promise<Metadata> {
  const { type } = await params;
  return { title: isContentType(type) ? definition(type).label : "Not found" };
}

const skillGroups = [
  { group: "languages", label: "Programming languages" },
  { group: "tools", label: "Tools" },
  { group: "practices", label: "Ways of testing" },
] as const;

function rows(type: ContentType, items: AdminItem[]) {
  return items.map((item) => ({
    id: item.id,
    label: item.title,
    content: (
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 pr-2">
        <Link href={`/admin/${type}/${item.id}`} className="font-medium underline-offset-4 transition-colors hover:text-accent hover:underline">
          {item.title}
        </Link>
        <StatusBadge status={item.status} />
      </div>
    ),
  }));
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
        <Link href={`/admin/${type}/new`} className={button.primary}>
          Add a {def.singular}
        </Link>
      </div>
      <Notice searchParams={searchParams} />
      {items.length === 0 ? (
        <p className="mt-8 text-ink-2">Nothing here yet. Add the first {def.singular}.</p>
      ) : type === "skills" ? (
        <>
          <p className="mt-6 text-sm text-muted">Drag the handle to change the order within a group. The site follows it straight away.</p>
          {skillGroups.map(({ group, label }) => {
            const inGroup = items.filter((item) => item.draft.group === group);
            return (
              <section key={group} aria-labelledby={`group-${group}`} className="mt-8">
                <h2 id={`group-${group}`} className="text-lg font-bold">
                  {label} <span className="font-normal text-muted">({inGroup.length})</span>
                </h2>
                {inGroup.length ? (
                  <SortableList onReorder={reorderSome.bind(null, type)} className="mt-2 divide-y divide-grid border-y border-grid" items={rows(type, inGroup)} />
                ) : (
                  <p className="mt-2 text-sm text-ink-2">None yet.</p>
                )}
              </section>
            );
          })}
        </>
      ) : (
        <>
          <p className="mt-6 text-sm text-muted">Drag the handle to change the order. The site follows it straight away.</p>
          <SortableList onReorder={reorderItems.bind(null, type)} className="mt-3 divide-y divide-grid border-y border-grid" items={rows(type, items)} />
        </>
      )}
    </>
  );
}

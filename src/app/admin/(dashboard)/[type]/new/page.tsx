import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { saveItem } from "@/admin/actions";
import { skillLinkOptions } from "@/admin/queries";
import { definition, isContentType } from "@/admin/registry";
import { ItemForm } from "@/components/admin/ItemForm";
import { requireAdmin } from "@/lib/admin-guard";
import { textLink } from "@/components/ui/styles";

// Every dashboard page waits for the login check, so navigations here can't be instant (on purpose).
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/admin/[type]/new">): Promise<Metadata> {
  const { type } = await params;
  return { title: isContentType(type) ? `Add a ${definition(type).singular}` : "Not found" };
}

export default async function NewItemPage({ params }: PageProps<"/admin/[type]/new">) {
  await requireAdmin();
  const { type } = await params;
  if (!isContentType(type)) notFound();
  const def = definition(type);
  const options = type === "skills" ? await skillLinkOptions() : undefined;
  const defaults: Record<string, unknown> =
    type === "experience" ? { employmentType: "Full time" } : type === "skills" ? { group: "tools" } : {};

  return (
    <>
      <Link href={`/admin/${type}`} className={`text-sm text-ink-2 underline ${textLink}`}>
        {def.label}
      </Link>
      <h1 className="mt-3 text-3xl font-bold">Add a {def.singular}</h1>
      <ItemForm action={saveItem.bind(null, type, null)} fields={def.fields} values={defaults} options={options} />
    </>
  );
}

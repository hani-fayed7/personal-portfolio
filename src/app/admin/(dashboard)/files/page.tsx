import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-guard";

export const metadata: Metadata = { title: "Files" };

export default async function Page() {
  await requireAdmin();
  return <h1 className="text-3xl font-bold">Files</h1>;
}

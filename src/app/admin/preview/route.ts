import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-guard";
import { safePath } from "@/lib/safe-path";

// Turns on Draft Mode for the signed-in admin only, then opens the page to preview.
export async function GET(request: Request) {
  if (!(await getAdminSession())) redirect("/admin/login");
  (await draftMode()).enable();
  redirect(safePath(new URL(request.url).searchParams.get("path")));
}

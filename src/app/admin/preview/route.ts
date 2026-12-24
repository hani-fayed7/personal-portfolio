import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-guard";
import { PREVIEW_RETURN_COOKIE, safeAdminPath, safePath } from "@/lib/safe-path";

// Turns on Draft Mode for the signed-in admin only, remembers which dashboard page the
// preview started from (for Exit preview), then opens the page to preview.
export async function GET(request: Request) {
  if (!(await getAdminSession())) redirect("/admin/login");
  const params = new URL(request.url).searchParams;
  (await draftMode()).enable();
  (await cookies()).set(PREVIEW_RETURN_COOKIE, safeAdminPath(params.get("from")), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });
  redirect(safePath(params.get("path")));
}

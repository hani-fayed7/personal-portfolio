import { cookies, draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { PREVIEW_RETURN_COOKIE, safeAdminPath } from "@/lib/safe-path";

// Turns preview off and goes back to the dashboard page the preview started from.
export async function GET() {
  (await draftMode()).disable();
  const jar = await cookies();
  const back = safeAdminPath(jar.get(PREVIEW_RETURN_COOKIE)?.value ?? null);
  jar.delete(PREVIEW_RETURN_COOKIE);
  redirect(back);
}

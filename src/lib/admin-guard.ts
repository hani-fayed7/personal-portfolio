import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import "server-only";
import { auth } from "@/lib/auth";

/** The signed-in admin's session, or null. Checked against the database on the server. */
export const getAdminSession = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin" || session.user.banned) return null;
  return session;
});

/**
 * Every admin page, layout and server action calls this first.
 * Anyone who isn't the signed-in admin is sent to the login page.
 */
export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}

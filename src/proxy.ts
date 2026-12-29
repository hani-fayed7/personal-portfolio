import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { publishedProjectSlugs } from "@/lib/project-slugs";

// Project pages are in the previous design's folder; /projects/… is sent there by next.config.ts.
const projectPath = "/fly/projects/";
const publicAdminPaths = ["/admin/login", "/admin/forgot-password", "/admin/reset-password"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Unknown project: answer with a real 404 status before the page starts streaming.
  // (Skipped while the admin previews drafts: a draft-only project must open.)
  if (pathname.startsWith(projectPath) && !request.cookies.has("__prerender_bypass")) {
    const slug = decodeURIComponent(pathname.slice(projectPath.length));
    const slugs = await publishedProjectSlugs();
    if (slugs && !slugs.has(slug)) {
      return NextResponse.rewrite(new URL("/__not-found", request.url));
    }
    return NextResponse.next();
  }
  if (pathname.startsWith(projectPath)) return NextResponse.next();

  // Admin: a fast first check only. No session cookie means straight to the login page.
  // The real check is requireAdmin() on the server, in every admin page and action.
  if (publicAdminPaths.includes(pathname)) return NextResponse.next();
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin", "/admin/:path*", "/fly/projects/:slug"] };

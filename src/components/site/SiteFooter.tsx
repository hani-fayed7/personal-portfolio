import Link from "next/link";
import { getSite } from "@/content/public";
import { ProfileLinks } from "./ProfileLinks";

export async function SiteFooter() {
  const site = await getSite();
  return (
    <footer className="site-footer">
      <div className="site-footer-inside">
        <div>
          <p className="text-2xl font-bold">{site?.name ?? "Hani Fayed"}</p>
          <p className="mt-1 text-muted">{site?.role ?? "QA Engineer"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          {site ? (
            <ProfileLinks
              email={site.email}
              linkedinUrl={site.linkedinUrl}
              githubUrl={site.githubUrl}
              className="flex flex-wrap gap-x-6 gap-y-1"
            />
          ) : null}
          <Link href="/fly/contact" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-accent hover:underline">
            Contact form
          </Link>
        </div>
      </div>
    </footer>
  );
}

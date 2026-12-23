import Link from "next/link";
import { getSite } from "@/content/public";
import { ProfileLinks } from "./ProfileLinks";

export async function SiteFooter() {
  const site = await getSite();
  return (
    <footer className="mt-auto border-t border-grid">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-12 md:flex-row md:items-end md:justify-between md:px-10">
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
          <Link href="/contact" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-accent hover:underline">
            Contact form
          </Link>
        </div>
      </div>
    </footer>
  );
}

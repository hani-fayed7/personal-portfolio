import Link from "next/link";
import { getSite } from "@/content/public";

export async function SiteFooter() {
  const site = await getSite();
  return (
    <footer className="mt-auto border-t border-grid">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-12 md:flex-row md:items-end md:justify-between md:px-10">
        <div>
          <p className="text-2xl font-bold">{site?.name ?? "Hani Fayed"}</p>
          <p className="mt-1 text-muted">{site ? `${site.role} in ${site.location}` : "QA Engineer"}</p>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {site ? (
            <>
              <li>
                <a href={`mailto:${site.email}`} className="underline-offset-4 hover:underline">
                  {site.email}
                </a>
              </li>
              <li>
                <a href={site.linkedinUrl} className="underline-offset-4 hover:underline">
                  LinkedIn
                </a>
              </li>
              <li>
                <a href={site.githubUrl} className="underline-offset-4 hover:underline">
                  GitHub
                </a>
              </li>
            </>
          ) : null}
          <li>
            <Link href="/contact" className="underline-offset-4 hover:underline">
              Contact form
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}

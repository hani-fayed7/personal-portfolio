import { getSite } from "@/content/public";

/**
 * The logo at the top left: the uploaded logo image, or the logo text (HF by default).
 * Set on the dashboard's Home and About page. Decorative: the link around it carries the name.
 */
export async function SiteBrand() {
  const site = await getSite();
  if (site?.logoMediaId) {
    // eslint-disable-next-line @next/next/no-img-element -- a small logo of unknown shape, served as uploaded
    return <img src={`/media/${site.logoMediaId}`} alt="" className="block h-8 w-auto max-w-40 object-contain" />;
  }
  return <span aria-hidden="true">{site?.logoText || "HF"}</span>;
}

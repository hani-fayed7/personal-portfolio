import { getSite } from "@/content/public";
import { shareCard, shareCardSize } from "@/lib/share-card";

export const size = shareCardSize;
export const contentType = "image/png";
export const alt = "Hani Fayed, QA engineer: the name and role on a blueprint grid.";

export default async function Image() {
  const site = await getSite();
  return shareCard({
    title: site?.name ?? "Hani Fayed",
    line: site?.intro,
    footer: site?.role ?? "QA Engineer",
  });
}

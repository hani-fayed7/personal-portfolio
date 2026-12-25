import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { About } from "@/components/home/About";
import { getEducation, getLanguages, getSite } from "@/content/public";
import { PrototypeLoader } from "./PrototypeLoader";

// Prototypes of the redesigned opening screen: three versions behind a picker. Local only,
// nothing in the real site imports from here. Delete the folder once a version is chosen.
export const metadata: Metadata = { title: "Opening prototypes", robots: { index: false, follow: false } };

export default async function OpeningPrototypes() {
  if (process.env.NODE_ENV === "production") notFound();
  const [site, education, languages] = await Promise.all([getSite(), getEducation(), getLanguages()]);
  if (!site) notFound();
  return (
    <PrototypeLoader site={{ name: site.name, role: site.role, intro: site.intro }}>
      <About site={site} education={education} languages={languages} />
    </PrototypeLoader>
  );
}

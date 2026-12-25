import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCertifications, getEducation, getExperiences, getLanguages, getProjects, getSite, getSkills } from "@/content/public";
import { makeJourney } from "./content";
import { PrototypeLoader } from "./PrototypeLoader";
import "./follow.css";

// Fourth-round prototype of the redesign: "Follow the bug", in three versions behind a picker.
// The original colours and fonts, and the original magnifier. Local only, and nothing in the
// real site imports from here. Delete the folder once the chosen version is built in.
export const metadata: Metadata = { title: "Follow the bug prototype", robots: { index: false, follow: false } };

export default async function FollowTheBugPrototype() {
  if (process.env.NODE_ENV === "production") notFound();
  const [site, jobs, projects, skills, certifications, education, languages] = await Promise.all([
    getSite(),
    getExperiences(),
    getProjects(),
    getSkills(),
    getCertifications(),
    getEducation(),
    getLanguages(),
  ]);
  if (!site) notFound();
  return <PrototypeLoader journey={makeJourney({ site, jobs, projects, skills, certifications, education, languages })} />;
}

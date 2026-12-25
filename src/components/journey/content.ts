import type { SkillData } from "@/content/schemas";

// The stops along the line, made from the published content. Nothing here is invented.

export type StopKind =
  | "opening" | "about" | "payment" | "apps" | "migration" | "login" | "meeting"
  | "skills" | "training" | "cart" | "application" | "robot" | "contact" | "general";

export type Detail = {
  title: string;
  meta: string;
  lead?: string;
  parts: { heading: string; text?: string; list?: string[] }[];
  tools: string[];
  links: { label: string; url: string }[];
  images: { src: string; alt: string }[];
};

export type StopSkill = { id: string; name: string; logo: string; group: SkillData["group"]; usedAt: string[] };

export type Stop = {
  id: string;
  kind: StopKind;
  /** The part of the menu this stop belongs to. */
  area: "top" | "about" | "experience" | "skills" | "projects" | "contact";
  title: string;
  meta?: string;
  text?: string;
  points?: string[];
  more?: { label: string; detail: Detail };
  image?: string;
  skills?: StopSkill[];
  certificates?: { name: string; issuer?: string }[];
  facts?: { term: string; value: string }[];
};

export type Journey = {
  name: string;
  logo: string;
  logoImage: string | null;
  role: string;
  intro: string;
  email: string;
  linkedin: string;
  github: string;
  hasCv: boolean;
  stops: Stop[];
};

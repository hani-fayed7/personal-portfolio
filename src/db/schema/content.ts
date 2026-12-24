import {
  datetime,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";
import type {
  CertificationData,
  EducationData,
  ExperienceData,
  LanguageData,
  ProjectData,
  SiteSettingsData,
  SkillData,
} from "@/content/schemas";
import { jsonText } from "../columns";

// Every content item keeps a draft and a published copy.
// Editing changes the draft; publishing copies it to `published`;
// unpublishing sets `published` to null. Public pages read `published` only.
const contentColumns = <T>() => ({
  id: varchar("id", { length: 36 }).primaryKey(),
  position: int("position").notNull().default(0),
  draft: jsonText<T>("draft").notNull(),
  published: jsonText<T>("published"),
  publishedAt: datetime("published_at", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow().onUpdateNow(),
});

export const experiences = mysqlTable("experiences", contentColumns<ExperienceData>());
export const projects = mysqlTable(
  "projects",
  { ...contentColumns<ProjectData>(), slug: varchar("slug", { length: 120 }).notNull() },
  (table) => [uniqueIndex("projects_slug_unique").on(table.slug)],
);
export const skills = mysqlTable("skills", contentColumns<SkillData>());
export const certifications = mysqlTable("certifications", contentColumns<CertificationData>());
export const education = mysqlTable("education", contentColumns<EducationData>());
export const languages = mysqlTable("languages", contentColumns<LanguageData>());

/** A single row with id "site": name, intro, About text, links, CV and portrait. */
export const siteSettings = mysqlTable("site_settings", contentColumns<SiteSettingsData>());

export const media = mysqlTable("media", {
  id: varchar("id", { length: 36 }).primaryKey(),
  kind: mysqlEnum("kind", ["image", "cv"]).notNull(),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  mimeType: varchar("mime_type", { length: 100 }).notNull(),
  sizeBytes: int("size_bytes").notNull(),
  altText: varchar("alt_text", { length: 300 }).notNull().default(""),
  storageKey: varchar("storage_key", { length: 100 }).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const contactMessages = mysqlTable(
  "contact_messages",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    message: text("message").notNull(),
    ipHash: varchar("ip_hash", { length: 64 }).notNull(),
    readAt: datetime("read_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [index("contact_messages_created_idx").on(table.createdAt)],
);

export const contactRateLimits = mysqlTable("contact_rate_limits", {
  key: varchar("key", { length: 64 }).primaryKey(),
  count: int("count").notNull(),
  windowStart: datetime("window_start", { mode: "date" }).notNull(),
});

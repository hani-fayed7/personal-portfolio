import type { z } from "zod";
import { definition, type ContentType, type Field } from "./registry";
import { parseLines, parseLinks } from "./form-values";

export type FieldErrors = Record<string, string>;

/**
 * Turns a submitted edit form into the item's data, then validates it with the type's schema.
 * Fields not on the form (a project's images) are kept from the current draft.
 */
export function readItemForm(
  type: ContentType,
  form: FormData,
  current: Record<string, unknown> | null,
): { data: Record<string, unknown> | null; errors: FieldErrors } {
  const def = definition(type);
  const fallback = type === "projects" && !Array.isArray(current?.images) ? { images: [] } : {};
  return readForm(def.fields, def.schema, form, { ...fallback, ...(current ?? {}) });
}

/** The same, for any set of fields and schema (also used for Home and About). */
export function readForm(
  fields: Field[],
  schema: z.ZodType,
  form: FormData,
  current: Record<string, unknown> | null,
): { data: Record<string, unknown> | null; errors: FieldErrors } {
  const def = { fields, schema };
  const values: Record<string, unknown> = { ...(current ?? {}) };
  const errors: FieldErrors = {};
  const text = (name: string) => String(form.get(name) ?? "").trim();

  for (const field of def.fields) {
    switch (field.kind) {
      case "text":
      case "textarea":
      case "url":
        values[field.name] = field.optional && !text(field.name) && field.kind !== "textarea" ? undefined : text(field.name);
        break;
      case "month":
        values[field.name] = field.optional && !text(field.name) ? null : text(field.name);
        break;
      case "lines":
        values[field.name] = parseLines(String(form.get(field.name) ?? ""));
        break;
      case "links": {
        const { links, error } = parseLinks(String(form.get(field.name) ?? ""));
        values[field.name] = links;
        if (error) errors[field.name] = error;
        break;
      }
      case "select":
        values[field.name] = text(field.name);
        break;
      case "checkbox":
        values[field.name] = form.get(field.name) === "on";
        break;
      case "skill-links":
        values.experienceIds = form.getAll("experienceIds").map(String);
        values.projectIds = form.getAll("projectIds").map(String);
        break;
    }
  }

  const result = def.schema.safeParse(values);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const name = String(issue.path[0] ?? "form");
      errors[name] ??= issue.message;
    }
  }
  if (Object.keys(errors).length) return { data: null, errors };
  return { data: result.data as Record<string, unknown>, errors };
}

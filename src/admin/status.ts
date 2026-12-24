export type ItemStatus = "Published" | "Draft only" | "Unpublished changes";

/** JSON with keys sorted, so two copies with the same content compare equal. */
function stable(value: unknown): string {
  return JSON.stringify(value, (_key, inner) =>
    inner && typeof inner === "object" && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => a.localeCompare(b)))
      : inner,
  );
}

export function itemStatus(draft: unknown, published: unknown | null): ItemStatus {
  if (published === null || published === undefined) return "Draft only";
  return stable(draft) === stable(published) ? "Published" : "Unpublished changes";
}

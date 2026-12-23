import type { ItemStatus } from "@/admin/status";

const styles: Record<ItemStatus, string> = {
  Published: "border-ink/30 text-ink",
  "Draft only": "border-dashed border-muted text-muted",
  "Unpublished changes": "border-accent text-accent",
};

export function StatusBadge({ status }: { status: ItemStatus }) {
  return <span className={`inline-block rounded border px-2 py-0.5 text-xs ${styles[status]}`}>{status}</span>;
}

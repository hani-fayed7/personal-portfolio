/** "23 Dec 2026, 18:35 UTC" */
export function formatDateTime(date: Date): string {
  return `${date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}, ${date.toISOString().slice(11, 16)} UTC`;
}

/** One item per non-empty line, trimmed. */
export function parseLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** "Label | https://…" per line. */
export function parseLinks(text: string): { links: { label: string; url: string }[]; error: string | null } {
  const links: { label: string; url: string }[] = [];
  const lines = parseLines(text);
  for (const [index, line] of lines.entries()) {
    const separator = line.indexOf("|");
    if (separator === -1) {
      return { links: [], error: `Line ${index + 1}: write the label, then " | ", then the web address.` };
    }
    links.push({ label: line.slice(0, separator).trim(), url: line.slice(separator + 1).trim() });
  }
  return { links, error: null };
}

export const linksToText = (links: { label: string; url: string }[]) =>
  links.map((link) => `${link.label} | ${link.url}`).join("\n");

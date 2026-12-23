/** Only same-site paths like "/projects/x" or "/#skills"; anything else becomes "/". */
export function safePath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  return value;
}

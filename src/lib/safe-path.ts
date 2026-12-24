/** Only same-site paths like "/projects/x" or "/#skills"; anything else becomes "/". */
export const PREVIEW_RETURN_COOKIE = "hf-preview-return";

/** Only dashboard paths ("/admin/..."); anything else becomes the dashboard overview. */
export function safeAdminPath(value: string | null): string {
  const path = safePath(value);
  return path === "/admin" || path.startsWith("/admin/") ? path : "/admin";
}

export function safePath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  return value;
}

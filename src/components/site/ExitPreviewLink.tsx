"use client";

import { usePathname } from "next/navigation";

export function ExitPreviewLink() {
  const pathname = usePathname();
  return (
    <a href={`/exit-preview?path=${encodeURIComponent(pathname)}`} className="font-medium underline underline-offset-4">
      Exit preview
    </a>
  );
}

import { after } from "next/server";
import { revalidateTag, updateTag } from "next/cache";
import { CONTENT_TAG } from "@/content/public";
import { forgetProjectSlugs } from "@/lib/project-slugs";

/**
 * How long after a publish the public pages are built once more. A page a visitor caused
 * to be built while the publish happened may have read the old content, and Next stamps a
 * stored page with the time its build *finished*, so it would count as current. Builds take
 * well under a second; this leaves a wide margin.
 */
export const SETTLE_MS = 3000;

/**
 * Call after anything that changes public content (Server Actions only). The site shows the
 * change straight away, and again from fresh data a moment later (see SETTLE_MS).
 */
export function publicContentChanged(tag: string = CONTENT_TAG) {
  updateTag(tag);
  forgetProjectSlugs();
  after(async () => {
    await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
    revalidateTag(tag, { expire: 0 });
    forgetProjectSlugs();
  });
}

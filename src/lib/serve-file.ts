import { readFile } from "node:fs/promises";
import { uploadPath } from "@/lib/uploads";

type StoredFile = { storageKey: string; mimeType: string };

/** Reads a stored upload and returns it as a response, or a 404 if the file is missing on disk. */
export async function serveStoredFile(file: StoredFile, headers: Record<string, string>) {
  try {
    const bytes = await readFile(uploadPath(file.storageKey));
    return new Response(bytes, {
      headers: { "Content-Type": file.mimeType, "X-Content-Type-Options": "nosniff", ...headers },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

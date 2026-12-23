import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { db } from "@/db/client";
import { media } from "@/db/schema";
import { getEnv } from "@/lib/env";

export type Media = typeof media.$inferSelect;

export type NewUpload = {
  bytes: Uint8Array;
  fileName: string;
  mimeType: string;
  kind: Media["kind"];
  altText?: string;
};

/** Where a stored file lives on disk. Files are named by a random key, never by the uploaded name. */
export function uploadPath(storageKey: string): string {
  if (!/^[a-f0-9-]{36}\.[a-z0-9]{2,5}$/.test(storageKey)) throw new Error("Invalid storage key");
  return join(getEnv().UPLOADS_DIR, storageKey);
}

export async function saveUpload(upload: NewUpload): Promise<Media> {
  const id = randomUUID();
  const extension = extname(upload.fileName).toLowerCase().replace(/[^.a-z0-9]/g, "") || ".bin";
  const storageKey = `${id}${extension}`;
  await mkdir(getEnv().UPLOADS_DIR, { recursive: true });
  await writeFile(uploadPath(storageKey), upload.bytes);
  const row: Media = {
    id,
    kind: upload.kind,
    fileName: upload.fileName,
    mimeType: upload.mimeType,
    sizeBytes: upload.bytes.byteLength,
    altText: upload.altText ?? "",
    storageKey,
    createdAt: new Date(),
  };
  await db.insert(media).values(row);
  return row;
}

export async function deleteUploadFile(storageKey: string): Promise<void> {
  await rm(uploadPath(storageKey), { force: true });
}

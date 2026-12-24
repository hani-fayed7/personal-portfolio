// Uploads are identified by their first bytes, never by their name or the browser's claim.

export type AllowedType = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((value, index) => bytes[offset + index] === value);

const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));

export function detectFileType(bytes: Uint8Array): AllowedType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, ascii("RIFF")) && startsWith(bytes, ascii("WEBP"), 8)) return "image/webp";
  if (startsWith(bytes, ascii("%PDF-"))) return "application/pdf";
  return null;
}

export type UploadCheck = { ok: true; mimeType: AllowedType } | { ok: false; error: string };

export function checkUpload(bytes: Uint8Array, kind: "image" | "cv"): UploadCheck {
  if (bytes.byteLength === 0) return { ok: false, error: "Choose a file to upload." };
  if (bytes.byteLength > MAX_UPLOAD_BYTES) return { ok: false, error: "The file is larger than 5 MB." };
  const type = detectFileType(bytes);
  if (kind === "cv") {
    return type === "application/pdf" ? { ok: true, mimeType: type } : { ok: false, error: "The CV must be a PDF file." };
  }
  return type && type !== "application/pdf"
    ? { ok: true, mimeType: type }
    : { ok: false, error: "This file isn't a JPEG, PNG or WebP image." };
}

export const extensionFor: Record<AllowedType, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

import { describe, expect, it } from "vitest";
import { checkUpload, detectFileType } from "@/lib/file-type";

const bytes = (...values: number[]) => new Uint8Array([...values, ...new Array(16).fill(0)]);
const ascii = (text: string) => new TextEncoder().encode(text);

describe("detectFileType", () => {
  it("recognises JPEG", () => expect(detectFileType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg"));
  it("recognises PNG", () => expect(detectFileType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png"));
  it("recognises WebP", () => expect(detectFileType(ascii("RIFF\x00\x00\x00\x00WEBPVP8 "))).toBe("image/webp"));
  it("recognises PDF", () => expect(detectFileType(ascii("%PDF-1.7\n"))).toBe("application/pdf"));
  it("rejects a text file renamed .jpg", () => expect(detectFileType(ascii("hello, I am not an image"))).toBeNull());
  it("rejects an empty file", () => expect(detectFileType(new Uint8Array())).toBeNull());
});

describe("checkUpload", () => {
  it("accepts an image for an image upload", () => {
    expect(checkUpload(bytes(0xff, 0xd8, 0xff), "image")).toEqual({ ok: true, mimeType: "image/jpeg" });
  });

  it("explains a file that isn't an image", () => {
    expect(checkUpload(ascii("%PDF-1.7"), "image")).toEqual({
      ok: false,
      error: "This file isn't a JPEG, PNG or WebP image.",
    });
  });

  it("explains a CV that isn't a PDF", () => {
    expect(checkUpload(bytes(0xff, 0xd8, 0xff), "cv")).toEqual({ ok: false, error: "The CV must be a PDF file." });
  });

  it("refuses files over 5 MB", () => {
    const big = new Uint8Array(5 * 1024 * 1024 + 1);
    big.set([0xff, 0xd8, 0xff]);
    expect(checkUpload(big, "image")).toEqual({ ok: false, error: "The file is larger than 5 MB." });
  });

  it("asks for a file when none was chosen", () => {
    expect(checkUpload(new Uint8Array(), "image")).toEqual({ ok: false, error: "Choose a file to upload." });
  });
});

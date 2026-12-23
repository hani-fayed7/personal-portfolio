import sharp from "sharp";

/** A small real JPEG, generated for the test. */
export async function testJpeg(): Promise<Buffer> {
  return sharp({ create: { width: 400, height: 300, channels: 3, background: "#4a7bd0" } }).jpeg().toBuffer();
}

/** A minimal PDF whose text contains a marker, so a download can be identified. */
export function testPdf(marker: string): Buffer {
  return Buffer.from(
    `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n% ${marker}\n`,
  );
}

export const notAnImage = () => Buffer.from("This is a text file pretending to be a photo.");

/** Starts like a JPEG but is just over the 5 MB limit. */
export function oversizedJpeg(): Buffer {
  const buffer = Buffer.alloc(5 * 1024 * 1024 + 10);
  buffer.set([0xff, 0xd8, 0xff, 0xe0]);
  return buffer;
}

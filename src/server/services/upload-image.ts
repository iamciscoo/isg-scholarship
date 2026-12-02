import "server-only";
import sharp from "sharp";
import { caseFileLimit, caseFileSizeError } from "@/lib/validation/case-file";

export async function normalizeUploadImage(file: File) {
  if (file.size < 1 || file.size > caseFileLimit) throw Error(caseFileSizeError);
  const data = Buffer.from(await file.arrayBuffer());
  let normalized: Buffer;
  try {
    // Any format sharp can decode (JPEG, PNG, WebP, GIF, TIFF, AVIF, HEIC) becomes WebP.
    const image = sharp(data, { limitInputPixels: 25000000, animated: false });
    await image.metadata();
    normalized = await image
      .rotate()
      .resize({ width: 2000, height: 2600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    throw Error("This image could not be read. Choose another file.");
  }
  if (normalized.length > caseFileLimit) throw Error(caseFileSizeError);
  return normalized;
}

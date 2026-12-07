import "server-only";
import sharp from "sharp";
import { maxBackgroundBytes } from "@/lib/label";

export const backgroundImageType = "image/webp";
export const backgroundImageDataPrefix = `data:${backgroundImageType};base64,`;

export async function prepareBackground(file: File) {
  if (!file.size || file.size > maxBackgroundBytes) {
    return { error: "Choose an image up to 4 MB." } as const;
  }

  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 16_777_216 });
    const { format, pages = 1 } = await image.metadata();
    if (!format || !["jpeg", "png", "webp"].includes(format) || pages > 1) {
      return { error: "Choose a PNG, JPEG, or still WebP image." } as const;
    }

    const bytes = await image.autoOrient()
      .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 92 })
      .toBuffer();
    return { image: `${backgroundImageDataPrefix}${bytes.toString("base64")}` } as const;
  } catch {
    return { error: "This image could not be read. Try a smaller PNG, JPEG, or WebP." } as const;
  }
}

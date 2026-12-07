import "server-only";
import { join } from "node:path";
import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import { backgroundImageDataPrefix } from "@/lib/background-image";
import type { Label } from "@/lib/label";
import { drawLabel } from "@/lib/render-label";

const fontDirectory = join(process.cwd(), "node_modules/@fontsource-variable/inter/files");
const subsets = ["cyrillic-ext", "cyrillic", "greek-ext", "greek", "vietnamese", "latin-ext", "latin"];

for (const subset of subsets) {
  const path = join(fontDirectory, `inter-${subset}-wght-normal.woff2`);
  if (!GlobalFonts.registerFromPath(path, "Inter Variable")) {
    throw new Error(`Could not load the Inter ${subset} font.`);
  }
}

export async function renderLabelPng(label: Label, backgroundImage: string | null) {
  if (backgroundImage !== null && !backgroundImage.startsWith(backgroundImageDataPrefix)) {
    throw new Error("Invalid saved background image.");
  }
  const background = backgroundImage === null
    ? null
    : await loadImage(Buffer.from(backgroundImage.slice(backgroundImageDataPrefix.length), "base64"));

  const canvas = createCanvas(1, 1);
  drawLabel(canvas, label, background, { scale: 2 });
  return canvas.encode("png");
}

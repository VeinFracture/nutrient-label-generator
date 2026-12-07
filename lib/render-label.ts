import { amountPattern, categoryInk, formatMass, formatNumber, getLabelTotals, type Label } from "./label";

export const labelCanvasWidth = 720;
const inset = 24;
const edge = labelCanvasWidth - inset;
const lineWidth = edge - inset;
const ingredientWidth = lineWidth - 210;
const fontFamily = '"Inter Variable", Arial, sans-serif';

type LabelBackground = Pick<HTMLImageElement, "naturalWidth" | "naturalHeight">;
type LabelContext<Background extends LabelBackground> = Pick<CanvasRenderingContext2D,
  "font" | "textAlign" | "fillStyle" | "fillText" | "measureText" | "fillRect" | "scale" | "textBaseline"
> & {
  drawImage(image: Background, x: number, y: number, width: number, height: number): void;
};
type LabelCanvas<Background extends LabelBackground> = {
  width: number;
  height: number;
  getContext(type: "2d", options: { alpha: boolean }): LabelContext<Background> | null;
};

export async function loadLabelFonts() {
  await Promise.all([500, 650, 750, 900].map((weight) => document.fonts.load(`${weight} 24px "Inter Variable"`)));
}

export async function loadLabelBackground(source: File | string | null) {
  if (!source) return null;
  const image = new Image();
  const url = typeof source === "string" ? source : URL.createObjectURL(source);
  try {
    image.src = url;
    await image.decode();
    return image;
  } finally {
    if (typeof source !== "string") URL.revokeObjectURL(url);
  }
}

function wrapText(context: Pick<CanvasRenderingContext2D, "measureText">, value: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";

  for (const word of value.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width <= maxWidth) {
      line = next;
      continue;
    }

    if (line) lines.push(line);
    line = "";
    for (const character of word) {
      if (line && context.measureText(line + character).width > maxWidth) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }

  if (line) lines.push(line);
  return lines;
}

export function drawLabel<Background extends LabelBackground = HTMLImageElement>(
  canvas: LabelCanvas<NoInfer<Background>>,
  label: Label,
  background: Background | null,
  { scale: requestedScale = 1, maxHeight = Infinity }: { scale?: number; maxHeight?: number } = {},
) {
  const drawingContext = canvas.getContext("2d", { alpha: false });
  if (!drawingContext) throw new Error("Canvas is unavailable.");
  const context = drawingContext;

  const draw: (() => void)[] = [];
  const { inkColor: ink, categoryColor } = label;
  const { servings, perServing, perContainer } = getLabelTotals(label);
  let y = inset;

  function text(value: string, x: number, top: number, size: number, weight: number, options?: {
    color?: string;
    align?: "left" | "right";
  }) {
    draw.push(() => {
      context.font = `${weight} ${size}px ${fontFamily}`;
      context.textAlign = options?.align ?? "left";
      context.fillStyle = options?.color ?? ink;
      context.fillText(value, x, top);
    });
  }

  function textBlock(value: string, x: number, top: number, options: {
    size: number;
    weight: number;
    maxWidth: number;
    lineHeight: number;
    color?: string;
  }) {
    const { size, weight, maxWidth, lineHeight, color } = options;
    context.font = `${weight} ${size}px ${fontFamily}`;
    const lines = wrapText(context, value, maxWidth);
    lines.forEach((line, index) => text(line, x, top + index * lineHeight, size, weight, { color }));
    return lines.length * lineHeight;
  }

  function rule(top: number, thickness = 1) {
    draw.push(() => {
      context.fillStyle = ink;
      context.fillRect(inset, top, lineWidth, thickness);
    });
  }

  y += textBlock(label.title.trim().toUpperCase() || "ACTIVE INGREDIENTS", inset, y, {
    size: 53, weight: 900, maxWidth: lineWidth, lineHeight: 55,
  }) + 9;
  rule(y, 4);
  y += 14;

  const facts = [
    ["Servings per container", servings ? formatNumber(servings) : "—"],
    ["Active ingredients per serving", formatMass(perServing)],
    ["Active ingredients per container", formatMass(perContainer)],
  ];
  for (const [name, value] of facts) {
    text(name, inset, y, 18, 650);
    text(value, edge, y - 1, 21, 900, { align: "right" });
    y += 27;
  }
  rule(y + 1, 4);
  y += 14;

  const categories = label.categories.map((category) => ({
    ...category,
    ingredients: category.ingredients.filter((ingredient) => ingredient.name.trim()),
  })).filter((category) => category.ingredients.length);

  if (categories.length) {
    text("Ingredient", inset, y, 15, 750);
    text("Amount per serving", edge, y, 15, 750, { align: "right" });
    y += 24;
    rule(y, 2);
    y += 2;
  }

  for (const category of categories) {
    if (category.name.trim()) {
      const top = y + 7;
      const fill = { height: 0 };
      draw.push(() => {
        context.fillStyle = categoryColor;
        context.fillRect(inset, top, lineWidth, fill.height);
      });
      fill.height = textBlock(category.name.toUpperCase(), inset + 12, top + 8, {
        size: 21, weight: 900, maxWidth: lineWidth - 24, lineHeight: 25, color: categoryInk(categoryColor),
      }) + 14;
      y = top + fill.height;
    }

    for (const item of category.ingredients) {
      y += 8;
      const amount = amountPattern.test(item.amount) ? `${formatNumber(Number(item.amount))} ${item.unit}` : "—";
      text(amount, edge, y, 23, 900, { align: "right" });
      y += textBlock(item.name.toUpperCase(), inset, y + 1, {
        size: 21, weight: 750, maxWidth: ingredientWidth, lineHeight: 25,
      });
      if (item.detail.trim()) {
        y += textBlock(item.detail, inset, y + 2, {
          size: 15, weight: 500, maxWidth: ingredientWidth, lineHeight: 20,
        }) + 2;
      }
      rule(y + 4);
      y += 5;
    }
  }

  const height = y + inset - 7;
  const visibleHeight = Math.min(height, maxHeight);
  const scale = Math.min(requestedScale, 16_384 / visibleHeight, Math.sqrt(32_000_000 / (labelCanvasWidth * visibleHeight)));
  canvas.width = Math.floor(labelCanvasWidth * scale);
  canvas.height = Math.floor(visibleHeight * scale);
  context.scale(scale, scale);
  context.textBaseline = "top";
  context.fillStyle = label.backgroundColor;
  context.fillRect(0, 0, labelCanvasWidth, visibleHeight);

  if (background) {
    const cover = Math.max(labelCanvasWidth / background.naturalWidth, height / background.naturalHeight);
    const imageWidth = background.naturalWidth * cover;
    const imageHeight = background.naturalHeight * cover;
    context.drawImage(background, (labelCanvasWidth - imageWidth) / 2, (height - imageHeight) / 2, imageWidth, imageHeight);
  }
  for (const paint of draw) paint();
}

export async function exportLabel(label: Label, name: string, source: File | string | null) {
  const [background] = await Promise.all([loadLabelBackground(source), loadLabelFonts()]);
  const canvas = document.createElement("canvas");
  drawLabel(canvas, label, background, { scale: 2 });
  const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!png) throw new Error("PNG encoding failed.");

  const url = URL.createObjectURL(png);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name.trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "active-ingredients"}.png`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

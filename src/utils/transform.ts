/**
 * Canvas-only image transformation for the Brand Kit Generator.
 * Everything runs in the browser; no file is ever uploaded.
 */

export type Fit = "cover" | "contain" | "fill";
export type OutputFormat = "image/png" | "image/jpeg" | "image/webp";

export interface TransformOptions {
  width: number;
  height: number;
  format: OutputFormat;
  /** Encoder quality for lossy formats. Defaults to 0.92. */
  quality?: number;
  /** How the source is placed in the output box. Defaults to "cover". */
  fit?: Fit;
  /** Painted behind the image. Omit to keep transparency (PNG/WebP only). */
  background?: string;
  /** Fraction of the short edge kept clear around the logo (maskable icons). */
  padding?: number;
  /** Recolours every visible pixel, for solid white/gold/monochrome variants. */
  tint?: string;
}

export interface FileSpec extends TransformOptions {
  name: string;
}

export interface Source {
  image: CanvasImageSource;
  width: number;
  height: number;
  /** Raw markup of an SVG upload, reused for a crisp favicon.svg. */
  svg?: string;
}

export interface DrawRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Bounds memory: a 12000px upload would otherwise be redrawn 24 times. */
const MAX_SOURCE_DIMENSION = 4096;

/** Every file the kit emits, apart from favicon.ico and site.webmanifest. */
export const FILE_SPECS: FileSpec[] = [
  { name: "favicon-16x16.png", width: 16, height: 16, format: "image/png" },
  { name: "favicon-32x32.png", width: 32, height: 32, format: "image/png" },
  { name: "favicon.svg", width: 64, height: 64, format: "image/png" },
  { name: "og-image.png", width: 1200, height: 630, format: "image/png", fit: "cover" },
  { name: "twitter-image.png", width: 1200, height: 600, format: "image/png", fit: "cover" },
  { name: "apple-touch-icon.png", width: 180, height: 180, format: "image/png" },
  { name: "android-chrome-192x192.png", width: 192, height: 192, format: "image/png" },
  { name: "android-chrome-512x512.png", width: 512, height: 512, format: "image/png" },
  { name: "logo-horizontal.png", width: 800, height: 200, format: "image/png", fit: "contain" },
  { name: "logo-horizontal@2x.png", width: 1600, height: 400, format: "image/png", fit: "contain" },
  { name: "logo-stacked.png", width: 400, height: 400, format: "image/png", fit: "contain" },
  { name: "logo-monogram.png", width: 512, height: 512, format: "image/png" },
  { name: "logo-white.png", width: 800, height: 200, format: "image/png", fit: "contain", tint: "#ffffff" },
  { name: "logo-dark.png", width: 800, height: 200, format: "image/png", fit: "contain", tint: "#111111" },
  { name: "logo-gold.png", width: 800, height: 200, format: "image/png", fit: "contain", tint: "#c9a227" },
  {
    name: "maskable-icon-512x512.png",
    width: 512,
    height: 512,
    format: "image/png",
    fit: "contain",
    background: "#ffffff",
    padding: 0.1,
  },
  {
    name: "android-chrome-192x192-maskable.png",
    width: 192,
    height: 192,
    format: "image/png",
    fit: "contain",
    background: "#ffffff",
    padding: 0.1,
  },
  { name: "splash-640x1136.png", width: 640, height: 1136, format: "image/png", fit: "contain", background: "#ffffff" },
  { name: "splash-750x1334.png", width: 750, height: 1334, format: "image/png", fit: "contain", background: "#ffffff" },
  {
    name: "splash-1125x2436.png",
    width: 1125,
    height: 2436,
    format: "image/png",
    fit: "contain",
    background: "#ffffff",
  },
  {
    name: "splash-1170x2532.png",
    width: 1170,
    height: 2532,
    format: "image/png",
    fit: "contain",
    background: "#ffffff",
  },
  {
    name: "splash-1290x2796.png",
    width: 1290,
    height: 2796,
    format: "image/png",
    fit: "contain",
    background: "#ffffff",
  },
  { name: "app-store-icon-1024.png", width: 1024, height: 1024, format: "image/png" },
  { name: "play-store-icon-512.png", width: 512, height: 512, format: "image/png" },
];

/**
 * Where the source lands inside a `width` x `height` box.
 * `cover` may overflow the box; callers clip when that matters.
 */
export function computeDrawRect(
  sourceWidth: number,
  sourceHeight: number,
  width: number,
  height: number,
  fit: Fit = "cover",
  padding = 0
): DrawRect {
  const inset = Math.min(Math.max(padding, 0), 0.45) * Math.min(width, height);
  const boxWidth = Math.max(1, width - inset * 2);
  const boxHeight = Math.max(1, height - inset * 2);

  if (fit === "fill") {
    return { x: inset, y: inset, width: boxWidth, height: boxHeight };
  }

  const scale =
    fit === "cover"
      ? Math.max(boxWidth / sourceWidth, boxHeight / sourceHeight)
      : Math.min(boxWidth / sourceWidth, boxHeight / sourceHeight);

  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;

  return {
    x: inset + (boxWidth - drawWidth) / 2,
    y: inset + (boxHeight - drawHeight) / 2,
    width: drawWidth,
    height: drawHeight,
  };
}

/** Wraps a PNG in an SVG envelope so favicon.svg keeps its declared size. */
export function svgEnvelope(pngBase64: string, size: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><image width="${size}" height="${size}" href="data:image/png;base64,${pngBase64}"/></svg>`;
}

/** Decodes the upload once, capped, and reuses it for every output. */
export async function loadSource(file: File): Promise<Source> {
  const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
  const svg = isSvg ? await file.text() : undefined;

  const url = URL.createObjectURL(file);
  let image: HTMLImageElement;
  try {
    image = await loadImage(url);
  } finally {
    URL.revokeObjectURL(url);
  }

  // An SVG without width/height attributes reports a zero intrinsic size.
  const intrinsic = readViewBox(svg);
  let width = image.naturalWidth || intrinsic.width;
  let height = image.naturalHeight || intrinsic.height;

  const cap = Math.min(1, MAX_SOURCE_DIMENSION / Math.max(width, height));
  if (cap === 1 && image.naturalWidth) {
    return { image, width, height, svg };
  }

  width = Math.max(1, Math.round(width * cap));
  height = Math.max(1, Math.round(height * cap));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.drawImage(image, 0, 0, width, height);

  return { image: canvas, width, height, svg };
}

export async function transformImage(source: Source, options: TransformOptions): Promise<Blob> {
  const { width, height, format, quality = 0.92, fit = "cover", padding = 0, tint } = options;

  // JPEG has no alpha: transparent pixels become black, so default to white.
  const background = options.background ?? (format === "image/jpeg" ? "#ffffff" : undefined);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  }

  const rect = computeDrawRect(source.width, source.height, width, height, fit, padding);

  const draw = (target: CanvasRenderingContext2D) => {
    // With padding, `cover` would spill into the clear area.
    const clip = padding > 0;
    if (clip) {
      const inset = padding * Math.min(width, height);
      target.save();
      target.beginPath();
      target.rect(inset, inset, width - inset * 2, height - inset * 2);
      target.clip();
    }
    target.drawImage(source.image, rect.x, rect.y, rect.width, rect.height);
    if (clip) target.restore();
  };

  if (tint) {
    const layer = document.createElement("canvas");
    layer.width = width;
    layer.height = height;
    const layerCtx = layer.getContext("2d");
    if (!layerCtx) throw new Error("Canvas 2D context unavailable");
    draw(layerCtx);
    layerCtx.globalCompositeOperation = "source-in";
    layerCtx.fillStyle = tint;
    layerCtx.fillRect(0, 0, width, height);
    ctx.drawImage(layer, 0, 0);
  } else {
    draw(ctx);
  }

  return toBlob(canvas, format, quality);
}

function readViewBox(svg?: string): { width: number; height: number } {
  const match = svg?.match(
    /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i
  );
  const width = match ? Number(match[1]) : 0;
  const height = match ? Number(match[2]) : 0;
  return width > 0 && height > 0 ? { width, height } : { width: 1024, height: 1024 };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = src;
  });
}

function toBlob(canvas: HTMLCanvasElement, format: OutputFormat, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Canvas toBlob returned null"))),
      format,
      quality
    );
  });
}

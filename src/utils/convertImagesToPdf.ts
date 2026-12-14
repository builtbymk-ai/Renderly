import type { PDFDocument, PDFImage } from "pdf-lib";

export type PdfPageSize = "a4" | "letter" | "fit";
export type PdfMargin = "none" | "small" | "medium";

/** Matches the six-slot spirit of the compressor without making the PDF huge. */
export const MAX_CONVERT_IMAGES = 20;

/** PDF sheets in points (1pt = 1/72in). */
const SHEETS: Record<Exclude<PdfPageSize, "fit">, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

const MARGINS: Record<PdfMargin, number> = { none: 0, small: 28, medium: 56 };

/** CSS pixels are 96 DPI, PDF points are 72 DPI. */
const PX_TO_PT = 0.75;

export interface ImageToPdfOptions {
  pageSize: PdfPageSize;
  margin: PdfMargin;
  onProgress?: (done: number, total: number) => void;
}

export interface ImageToPdfResult {
  blob: Blob;
  pageCount: number;
}

/** Builds a single PDF, one image per page, entirely in memory. */
export async function imagesToPdf(
  files: File[],
  options: ImageToPdfOptions
): Promise<ImageToPdfResult> {
  // Loaded on demand: compressor and brand-kit users never download pdf-lib.
  const { PDFDocument } = await import("pdf-lib");

  const doc = await PDFDocument.create();
  doc.setProducer("Renderly");
  doc.setCreator("Renderly — convert media");
  doc.setCreationDate(new Date());

  for (let index = 0; index < files.length; index++) {
    const image = await embedImage(doc, files[index]);
    drawPage(doc, image, options);
    options.onProgress?.(index + 1, files.length);
    await yieldToBrowser();
  }

  const bytes = await doc.save();
  return { blob: new Blob([bytes], { type: "application/pdf" }), pageCount: files.length };
}

function drawPage(doc: PDFDocument, image: PDFImage, options: ImageToPdfOptions): void {
  if (options.pageSize === "fit") {
    const width = Math.max(1, image.width * PX_TO_PT);
    const height = Math.max(1, image.height * PX_TO_PT);
    doc.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
    return;
  }

  const [portraitWidth, portraitHeight] = SHEETS[options.pageSize];
  // Turn the sheet sideways for landscape photos instead of shrinking them.
  const [sheetWidth, sheetHeight] =
    image.width > image.height ? [portraitHeight, portraitWidth] : [portraitWidth, portraitHeight];

  const margin = MARGINS[options.margin];
  const boxWidth = Math.max(1, sheetWidth - margin * 2);
  const boxHeight = Math.max(1, sheetHeight - margin * 2);
  const scale = Math.min(boxWidth / image.width, boxHeight / image.height);
  const width = image.width * scale;
  const height = image.height * scale;

  doc.addPage([sheetWidth, sheetHeight]).drawImage(image, {
    x: (sheetWidth - width) / 2,
    y: (sheetHeight - height) / 2,
    width,
    height,
  });
}

async function embedImage(doc: PDFDocument, file: File): Promise<PDFImage> {
  const bytes = await file.arrayBuffer();
  if (file.type === "image/png") return doc.embedPng(bytes);
  if (file.type === "image/jpeg") return doc.embedJpg(bytes);
  // pdf-lib only embeds JPEG and PNG, so everything else is rasterised first.
  return doc.embedJpg(await rasterizeToJpeg(file));
}

async function rasterizeToJpeg(file: File): Promise<ArrayBuffer> {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, image.naturalWidth);
    canvas.height = Math.max(1, image.naturalHeight);

    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas-unavailable");
    // JPEG has no alpha channel; white paper is the sensible default.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", 0.92);
    });
    if (!blob) throw new Error("encode-failed");
    return blob.arrayBuffer();
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image-read-failed"));
    image.src = url;
  });
}

function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

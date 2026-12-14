import { baseName } from "./download";

export type PdfImageFormat = "png" | "jpeg" | "webp";

/** Above this a phone can run out of memory mid-render. */
export const MAX_PDF_PAGES = 100;

export interface PdfInfo {
  pageCount: number;
}

export interface PdfToImagesOptions {
  pages: number[];
  format: PdfImageFormat;
  /** 2 ≈ 144 DPI, 3 ≈ 216 DPI. */
  scale: number;
  onProgress?: (done: number, total: number) => void;
}

export interface RenderedPage {
  pageNumber: number;
  name: string;
  blob: Blob;
  width: number;
  height: number;
}

type Pdfjs = typeof import("pdfjs-dist");
let pdfjsPromise: Promise<Pdfjs> | null = null;

/**
 * The renderer and its worker are separate chunks, so the PDF engine is only
 * fetched the first time someone actually reads a PDF.
 */
async function loadPdfjs(): Promise<Pdfjs> {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const pdfjs = await import("pdfjs-dist");
      const workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
      pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
      return pdfjs;
    })();
  }
  return pdfjsPromise;
}

async function openDocument(file: File) {
  const pdfjs = await loadPdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  // isEvalSupported:false keeps the engine usable under a strict CSP.
  return pdfjs.getDocument({ data, isEvalSupported: false }).promise;
}

export async function readPdfInfo(file: File): Promise<PdfInfo> {
  const doc = await openDocument(file);
  try {
    return { pageCount: doc.numPages };
  } finally {
    await doc.destroy();
  }
}

/** Renders the chosen pages one at a time, returning numbered images. */
export async function pdfToImages(
  file: File,
  options: PdfToImagesOptions
): Promise<RenderedPage[]> {
  const doc = await openDocument(file);
  const digits = Math.max(2, String(doc.numPages).length);
  const prefix = baseName(file.name);
  const rendered: RenderedPage[] = [];

  try {
    for (let index = 0; index < options.pages.length; index++) {
      const pageNumber = options.pages[index];
      const page = await doc.getPage(pageNumber);
      try {
        const viewport = page.getViewport({ scale: options.scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));

        const context = canvas.getContext("2d");
        if (!context) throw new Error("canvas-unavailable");
        // PDFs are transparent by default; screens and JPEGs expect paper.
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: context, viewport }).promise;

        const blob = await canvasToBlob(canvas, options.format);
        const extension = extensionFor(blob.type, options.format);
        rendered.push({
          pageNumber,
          name: `${prefix}-page-${String(pageNumber).padStart(digits, "0")}.${extension}`,
          blob,
          width: canvas.width,
          height: canvas.height,
        });
      } finally {
        page.cleanup();
      }

      options.onProgress?.(index + 1, options.pages.length);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  } finally {
    await doc.destroy();
  }

  return rendered;
}

/** Packs the rendered pages; JSZip is shared with the brand kit chunk. */
export async function pagesToZip(pages: RenderedPage[]): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const page of pages) zip.file(page.name, page.blob);
  return zip.generateAsync({ type: "blob" });
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: PdfImageFormat
): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, `image/${format}`, 0.92);
  });
  if (!blob) throw new Error("encode-failed");
  return blob;
}

/**
 * Browsers silently fall back to PNG when they cannot encode the requested
 * type, so the file extension follows what was actually produced.
 */
function extensionFor(actualType: string, requested: PdfImageFormat): string {
  if (actualType === "image/png") return "png";
  if (actualType === "image/jpeg") return "jpg";
  if (actualType === "image/webp") return "webp";
  return requested === "jpeg" ? "jpg" : requested;
}

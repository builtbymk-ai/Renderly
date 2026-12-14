export type CompressResult = {
  blob: Blob;
  format: string;
  quality: number;
  width: number;
  height: number;
};

/**
 * The user picks a *floor*, not a ceiling. An image may be compressed down to
 * any size as long as it does not fall below the chosen minimum. So the goal is
 * the smallest output that is still >= targetBytes.
 *
 * PNG/WEBP are converted to a lossy format during compression because lossless
 * PNG quality cannot be tuned through the Canvas API.
 */
const MIN_QUALITY = 0.05;
const MAX_QUALITY = 0.95;
const MAX_DIMENSION = 4096;

function mimeFor(file: File): "image/jpeg" | "image/webp" {
  // PNG and WEBP both become WEBP (widely supported, smaller). Everything else
  // (already lossy, or BMP/GIF) becomes JPEG.
  if (file.type === "image/png" || file.type === "image/webp") return "image/webp";
  return "image/jpeg";
}

export async function compressToFloor(
  file: File,
  targetBytes: number,
  onProgress?: (fraction: number) => void
): Promise<CompressResult> {
  const objectUrl = URL.createObjectURL(file);
  let img: HTMLImageElement;
  try {
    img = await loadImage(objectUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  let width = img.naturalWidth;
  let height = img.naturalHeight;
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const mime = mimeFor(file);

  // Already at or under the floor: compressing further would violate the
  // minimum the user asked for, so keep the original bytes untouched.
  if (file.size <= targetBytes) {
    onProgress?.(1);
    return { blob: file, format: file.type || mime, quality: 1, width, height };
  }

  // Canvas output size grows with quality, so binary search for the *lowest*
  // quality whose output still meets or exceeds the floor. That yields the
  // smallest possible file that respects the minimum.
  let best: { blob: Blob; quality: number } | null = null;

  const smallest = await renderToBlob(img, width, height, mime, MIN_QUALITY);
  onProgress?.(0.15);

  if (smallest.size >= targetBytes) {
    // Even maximum compression stays above the floor — take it.
    best = { blob: smallest, quality: MIN_QUALITY };
  } else {
    const largest = await renderToBlob(img, width, height, mime, MAX_QUALITY);
    if (largest.size < targetBytes) {
      // Cannot reach the floor even at the highest quality; keep the largest
      // result we can produce.
      best = { blob: largest, quality: MAX_QUALITY };
    } else {
      let lo = MIN_QUALITY;
      let hi = MAX_QUALITY;
      const maxIter = 7;
      for (let iter = 0; iter < maxIter; iter++) {
        const quality = round2((lo + hi) / 2);
        const blob = await renderToBlob(img, width, height, mime, quality);
        if (blob.size >= targetBytes) {
          best = { blob, quality };
          hi = quality;
        } else {
          lo = quality;
        }
        onProgress?.(0.15 + (iter / maxIter) * 0.85);
        if (hi - lo < 0.02) break;
      }
    }
    best = best ?? { blob: largest, quality: MAX_QUALITY };
  }

  return { blob: best.blob, format: mime, quality: best.quality, width, height };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = src;
  });
}

function renderToBlob(
  img: HTMLImageElement,
  width: number,
  height: number,
  mime: "image/jpeg" | "image/webp",
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas context unavailable"));
      return;
    }
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Canvas toBlob returned null"));
          return;
        }
        resolve(blob);
      },
      mime,
      quality
    );
  });
}

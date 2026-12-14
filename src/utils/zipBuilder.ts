import JSZip from "jszip";
import { encodeIco } from "./icoEncoder";
import { FILE_SPECS, loadSource, svgEnvelope, transformImage, type Source } from "./transform";

export const ZIP_NAME = "renderly-brand-kit.zip";

/** Sizes packed into favicon.ico. */
const ICO_SIZES = [16, 32];

export interface BuildProgress {
  done: number;
  total: number;
  name: string;
}

export interface GeneratedFile {
  name: string;
  width: number;
  height: number;
  /** What the contact sheet previews (an SVG is previewed as itself). */
  blob: Blob;
}

export interface BrandKitResult {
  zip: Blob;
  files: GeneratedFile[];
}

export function buildManifest(siteName: string) {
  return {
    name: siteName,
    short_name: siteName.slice(0, 12),
    icons: [
      { src: "android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
      { src: "maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    theme_color: "#ffffff",
    background_color: "#ffffff",
    display: "standalone",
  };
}

/** Builds the whole kit in memory. Nothing is persisted or uploaded. */
export async function buildBrandKit(
  file: File,
  onProgress?: (progress: BuildProgress) => void
): Promise<BrandKitResult> {
  const source = await loadSource(file);
  const zip = new JSZip();
  const files: GeneratedFile[] = [];
  const total = FILE_SPECS.length + 2; // + favicon.ico + site.webmanifest
  let done = 0;
  const step = (name: string) => onProgress?.({ done: ++done, total, name });

  for (const spec of FILE_SPECS) {
    let preview: Blob;
    let payload: Blob;

    if (spec.name === "favicon.svg") {
      // A real vector beats a 64px PNG wrapped in an envelope.
      if (source.svg) {
        payload = new Blob([source.svg], { type: "image/svg+xml" });
        preview = payload;
      } else {
        preview = await transformImage(source, spec);
        payload = new Blob([svgEnvelope(await toBase64(preview), spec.width)], {
          type: "image/svg+xml",
        });
      }
    } else {
      preview = await transformImage(source, spec);
      payload = preview;
    }

    zip.file(spec.name, payload);
    files.push({ name: spec.name, width: spec.width, height: spec.height, blob: preview });
    step(spec.name);
    // Let the browser paint the progress bar between files.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  zip.file("favicon.ico", await buildIco(source));
  step("favicon.ico");

  zip.file("site.webmanifest", JSON.stringify(buildManifest(siteNameFrom(file.name)), null, 2));
  step("site.webmanifest");

  return { zip: await zip.generateAsync({ type: "blob" }), files };
}

export function downloadBlob(blob: Blob, name = ZIP_NAME): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Revoking immediately can cancel a download that has not started yet.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function buildIco(source: Source): Promise<Blob> {
  const entries = await Promise.all(
    ICO_SIZES.map(async (size) => ({
      size,
      png: await (
        await transformImage(source, { width: size, height: size, format: "image/png" })
      ).arrayBuffer(),
    }))
  );
  return encodeIco(entries);
}

async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function siteNameFrom(fileName: string): string {
  const base = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();
  return base || "Brand";
}

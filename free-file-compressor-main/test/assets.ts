/**
 * Test harness for the compressor in a jsdom environment.
 *
 * jsdom has no real canvas encoder and never fires image load events, so these
 * helpers install a deterministic stand-in: canvas output size is a linear
 * function of quality (mirroring the real encoder), and images "load"
 * immediately.
 */

export interface CanvasModel {
  /** Encoder output size at quality 0 (most compression). */
  minBytes: number;
  /** Encoder output size at quality 1 (least compression). */
  maxBytes: number;
}

/** Mirrors the real encoder: higher quality produces a larger file. */
export const DEFAULT_CANVAS_MODEL: CanvasModel = {
  minBytes: 2 * 1024,
  maxBytes: 300 * 1024,
};

export function canvasSizeFor(model: CanvasModel, quality: number): number {
  return Math.round(model.minBytes + quality * (model.maxBytes - model.minBytes));
}

export interface ObjectUrlRecord {
  created: string[];
  revoked: string[];
}

export function createFakeFile(name: string, sizeBytes: number, type = "image/png"): File {
  const bytes = new Uint8Array(sizeBytes);
  for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 7 + name.length) % 256;
  return new File([bytes], name, { type });
}

export function installFakeImage(): () => void {
  const original = globalThis.Image;

  class FakeImage {
    naturalWidth = 1200;
    naturalHeight = 900;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    private currentSrc = "";

    get src(): string {
      return this.currentSrc;
    }

    set src(value: string) {
      this.currentSrc = value;
      setTimeout(() => this.onload?.(), 0);
    }
  }

  globalThis.Image = FakeImage as unknown as typeof Image;
  return () => {
    globalThis.Image = original;
  };
}

export function installFakeCanvas(model: CanvasModel = DEFAULT_CANVAS_MODEL): () => void {
  const originalGetContext = HTMLCanvasElement.prototype.getContext;
  const originalToBlob = HTMLCanvasElement.prototype.toBlob;

  const fakeContext = { clearRect() {}, drawImage() {} } as unknown as CanvasRenderingContext2D;
  HTMLCanvasElement.prototype.getContext = (() =>
    fakeContext) as unknown as typeof HTMLCanvasElement.prototype.getContext;

  HTMLCanvasElement.prototype.toBlob = function toBlob(
    callback: BlobCallback,
    type?: string,
    quality?: number
  ) {
    const size = canvasSizeFor(model, quality ?? 1);
    callback(new Blob([new Uint8Array(size)], { type: type ?? "image/png" }));
  };

  return () => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    HTMLCanvasElement.prototype.toBlob = originalToBlob;
  };
}

export function installFakeObjectUrls(record: ObjectUrlRecord): () => void {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  let counter = 0;

  URL.createObjectURL = () => {
    const url = `blob:mock-${++counter}`;
    record.created.push(url);
    return url;
  };
  URL.revokeObjectURL = (url: string) => {
    record.revoked.push(url);
  };

  return () => {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  };
}

/** jsdom's HTMLAnchorElement.click() attempts a navigation; stub it out. */
export function installDownloadStub(): { downloaded: string[]; restore: () => void } {
  const original = HTMLAnchorElement.prototype.click;
  const downloaded: string[] = [];

  HTMLAnchorElement.prototype.click = function click() {
    downloaded.push(this.download || this.href);
  };

  return {
    downloaded,
    restore: () => {
      HTMLAnchorElement.prototype.click = original;
    },
  };
}

/** jsdom has no ResizeObserver/IntersectionObserver; framer-motion probes for them. */
export function installObserverStubs(): () => void {
  const originalResize = globalThis.ResizeObserver;
  const originalIntersection = globalThis.IntersectionObserver;

  class StubObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords(): [] {
      return [];
    }
  }

  globalThis.ResizeObserver = StubObserver as unknown as typeof ResizeObserver;
  globalThis.IntersectionObserver = StubObserver as unknown as typeof IntersectionObserver;

  return () => {
    globalThis.ResizeObserver = originalResize;
    globalThis.IntersectionObserver = originalIntersection;
  };
}

export function installMatchMedia(): () => void {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;

  return () => {
    window.matchMedia = original;
  };
}

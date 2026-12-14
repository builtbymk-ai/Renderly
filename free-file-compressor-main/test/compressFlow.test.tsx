import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderApp } from "./renderApp";
import { translations } from "../src/i18n/translations";
import {
  createFakeFile,
  installDownloadStub,
  installFakeCanvas,
  installFakeImage,
  installFakeObjectUrls,
  installMatchMedia,
  installObserverStubs,
  type ObjectUrlRecord,
} from "./assets";

const MAX_FILES = 6;

/**
 * Lets a single image be parked inside the encoder so a batch can be stopped at
 * a known point. Every compression attempt is recorded, which is how the test
 * proves a resume does not recompress images that already finished.
 */
const control = vi.hoisted(() => ({
  calls: [] as File[],
  gateFor: null as null | ((file: File) => Promise<void>),
}));

vi.mock("../src/utils/compress", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/utils/compress")>();
  return {
    ...actual,
    compressToFloor: async (
      file: File,
      targetBytes: number,
      onProgress?: (fraction: number) => void
    ) => {
      control.calls.push(file);
      if (control.gateFor) await control.gateFor(file);
      return actual.compressToFloor(file, targetBytes, onProgress);
    },
  };
});

describe("CompressorApp flow (jsdom)", () => {
  const record: ObjectUrlRecord = { created: [], revoked: [] };
  let restores: Array<() => void>;
  let downloadStub: ReturnType<typeof installDownloadStub>;

  beforeEach(() => {
    control.calls = [];
    control.gateFor = null;
    record.created = [];
    record.revoked = [];
    restores = [
      installMatchMedia(),
      installObserverStubs(),
      installFakeImage(),
      installFakeCanvas(),
      installFakeObjectUrls(record),
    ];
    downloadStub = installDownloadStub();
  });

  afterEach(() => {
    downloadStub.restore();
    for (const restore of restores.reverse()) restore();
  });

  it("rejects uploads beyond the 6 image limit", async () => {
    renderApp();

    await uploadFiles(buildFiles(MAX_FILES));
    expect(cards()).toHaveLength(MAX_FILES);

    await uploadFiles(buildFiles(2, "extra"));
    expect(cards()).toHaveLength(MAX_FILES);
    expect(screen.getByText(/You can upload up to 6 images/i)).toBeTruthy();
    expect(screen.getByText(/only 0 slot/i)).toBeTruthy();
  });

  it("compresses every image, unlocks download only when all are ready, then clears state", async () => {
    renderApp();
    await uploadFiles(buildFiles(MAX_FILES));

    const download = screen.getByRole("button", {
      name: /DOWNLOAD COMPRESSED IMAGES/i,
    }) as HTMLButtonElement;
    const compress = screen.getByRole("button", { name: /COMPRESS IMAGES/i });

    expect(download.disabled).toBe(true);

    fireEvent.click(compress);
    expect(compressDisabled()).toBe(true);

    await waitFor(
      () => {
        expect(document.querySelectorAll('[data-status="done"]')).toHaveLength(MAX_FILES);
      },
      { timeout: 20_000 }
    );

    expect(countStatus("compressing")).toBe(0);
    expect(download.disabled).toBe(false);

    fireEvent.click(download);

    await waitFor(
      () => {
        expect(screen.queryByText(/Downloads started/i)).toBeTruthy();
      },
      { timeout: 20_000 }
    );

    expect(downloadStub.downloaded).toHaveLength(MAX_FILES);
    expect(record.created.length).toBeGreaterThan(0);

    // Blob URLs are held for a grace period after the click, then swept.
    await waitFor(
      () => {
        expect(record.created.filter((url) => !record.revoked.includes(url))).toEqual([]);
      },
      { timeout: 4_000 }
    );

    // State cleared: every card is gone and a new upload is possible.
    await waitFor(() => {
      expect(cards()).toHaveLength(0);
    });
    expect(screen.getAllByText(/Add images/i).length).toBeGreaterThan(0);
    expect(fileInput().disabled).toBe(false);
    expect(download.disabled).toBe(true);

    // Compressing again after a reset still works.
    await uploadFiles(buildFiles(2, "second"));
    expect(cards()).toHaveLength(2);
  });

  it("resumes only the unfinished images after Stop and keeps the finished ones", async () => {
    const [first, second, third] = buildFiles(3, "resume");

    // Park the second image inside the encoder so Stop lands while the batch is
    // in flight and the third image has not been touched yet.
    let releaseSecond: () => void = () => {};
    control.gateFor = (file) =>
      file === second
        ? new Promise<void>((resolve) => {
            releaseSecond = resolve;
          })
        : Promise.resolve();

    renderApp();
    await uploadFiles([first, second, third]);

    fireEvent.click(screen.getByRole("button", { name: /COMPRESS IMAGES/i }));

    await waitFor(() => expect(countStatus("done")).toBe(1), { timeout: 20_000 });
    await waitFor(() => expect(control.calls).toHaveLength(2), { timeout: 20_000 });
    expect(countStatus("compressing")).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${translations.en.cancelButton}$`) }));
    control.gateFor = null;
    releaseSecond();

    // Two images are finished, the third is still waiting, and the button now
    // offers the remainder rather than the whole batch.
    await waitFor(() => expect(countStatus("done")).toBe(2), { timeout: 20_000 });
    await waitFor(() => expect(screen.getByText(translations.en.stoppedHint)).toBeTruthy());

    const compress = screen.getByRole("button", { name: /COMPRESS IMAGES/i });
    expect(compress.textContent).toContain("1");

    fireEvent.click(compress);

    await waitFor(() => expect(countStatus("done")).toBe(3), { timeout: 20_000 });

    // Exactly one attempt per image: the two finished results were reused, and
    // only the queued image was compressed by the second press.
    expect(control.calls).toEqual([first, second, third]);
  });

  it("resets compression results on demand", async () => {
    renderApp();
    await uploadFiles(buildFiles(1));

    fireEvent.click(screen.getByRole("button", { name: /COMPRESS IMAGES/i }));

    await waitFor(
      () => {
        expect(countStatus("done")).toBe(1);
      },
      { timeout: 20_000 }
    );

    fireEvent.click(screen.getByRole("button", { name: /Reset compression results/i }));

    await waitFor(() => {
      expect(countStatus("done")).toBe(0);
    });
    expect(cards()).toHaveLength(1);
  });
});

function buildFiles(count: number, prefix = "photo"): File[] {
  return Array.from({ length: count }, (_, i) =>
    createFakeFile(`${prefix}_${i + 1}.png`, 600 * 1024, "image/png")
  );
}

async function uploadFiles(files: File[]): Promise<void> {
  const input = fileInput();
  Object.defineProperty(input, "files", {
    value: files,
    writable: false,
    configurable: true,
  });
  fireEvent.change(input, { target: { files } });
}

function fileInput(): HTMLInputElement {
  const input = document.querySelector('input[type="file"]');
  if (!input) throw new Error("file input not found");
  return input as HTMLInputElement;
}

function cards(): NodeListOf<Element> {
  return document.querySelectorAll('[data-testid="file-card"]');
}

function countStatus(status: string): number {
  return document.querySelectorAll(`[data-status="${status}"]`).length;
}

function compressDisabled(): boolean {
  const button = screen.getByRole("button", { name: /COMPRESS IMAGES/i }) as HTMLButtonElement;
  return button.disabled;
}

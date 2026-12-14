import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SummaryStrip } from "../src/components/SummaryStrip";
import { LanguageProvider } from "../src/i18n/LanguageContext";
import { translations } from "../src/i18n/translations";
import { summarizeCompression } from "../src/utils/summary";
import {
  createFakeFile,
  installDownloadStub,
  installFakeObjectUrls,
  installMatchMedia,
  installObserverStubs,
} from "./assets";

describe("SummaryStrip", () => {
  let restores: Array<() => void>;
  let downloadStub: ReturnType<typeof installDownloadStub>;
  let onRetryFailed: () => void;

  beforeEach(() => {
    restores = [
      installMatchMedia(),
      installObserverStubs(),
      installFakeObjectUrls({ created: [], revoked: [] }),
    ];
    downloadStub = installDownloadStub();
    onRetryFailed = vi.fn();
  });

  afterEach(() => {
    cleanup();
    downloadStub.restore();
    for (const restore of restores.reverse()) restore();
  });

  it("downloads the images that worked and names how many were skipped", async () => {
    const good = createFakeFile("good.png", 2048);
    const bad = createFakeFile("bad.png", 4096);
    const compressed = new Map<File, Blob | null>([
      [good, new Blob([new Uint8Array(64)], { type: "image/jpeg" })],
      [bad, null],
    ]);

    render(
      <LanguageProvider>
        <SummaryStrip
          summary={summarizeCompression([good, bad], compressed)}
          failed={1}
          busy={false}
          onRetryFailed={onRetryFailed}
          onFullReset={() => {}}
        />
      </LanguageProvider>
    );

    const button = screen.getByRole("button", {
      name: new RegExp(translations.en.downloadButton, "i"),
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(
      screen.getByText(translations.en.downloadPartial.replace("{count}", "1"))
    ).toBeTruthy();

    // The failure can be retried without clearing the successful images.
    fireEvent.click(screen.getByRole("button", { name: translations.en.retryFailed }));
    expect(onRetryFailed).toHaveBeenCalledTimes(1);
    expect(downloadStub.downloaded).toEqual([]);

    fireEvent.click(button);

    await waitFor(() => expect(downloadStub.downloaded).toEqual(["good_compressed.jpg"]));
  });

  it("derives totals from the compressed results only", () => {
    const good = createFakeFile("good.png", 4096);
    const bad = createFakeFile("bad.png", 1024);
    const compressed = new Map<File, Blob | null>([
      [good, new Blob([new Uint8Array(1024)], { type: "image/jpeg" })],
      [bad, null],
    ]);

    const summary = summarizeCompression([good, bad], compressed);

    expect(summary.total).toBe(2);
    expect(summary.entries).toHaveLength(1);
    expect(summary.before).toBe(4096);
    expect(summary.after).toBe(1024);
    expect(summary.savedPercent).toBe(75);
    expect(summary.ready).toBe(true);
  });
});

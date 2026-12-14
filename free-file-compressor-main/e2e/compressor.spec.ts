import { test, expect, type Download, type Page } from "@playwright/test";
import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeNoisePng } from "./helpers/makeNoisePng";

const FLOOR_KB = 150;
const MAX_FILES = 6;

interface Fixture {
  name: string;
  path: string;
  size: number;
}

/** Writes PNG fixtures to a temp dir and returns their names, paths and sizes. */
function writeFixtures(specs: Array<{ name: string; width: number; height: number; seed: number }>): Fixture[] {
  const dir = mkdtempSync(join(tmpdir(), "compressor-fixtures-"));
  return specs.map((spec) => {
    const buffer = makeNoisePng(spec.width, spec.height, spec.seed);
    const path = join(dir, spec.name);
    writeFileSync(path, buffer);
    return { name: spec.name, path, size: buffer.length };
  });
}

/** Records every object URL the app creates and revokes, so we can detect leaks. */
async function instrumentObjectUrls(page: Page) {
  await page.addInitScript(() => {
    const created = new Set<string>();
    const revoked = new Set<string>();
    const originalCreate = URL.createObjectURL.bind(URL);
    const originalRevoke = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = (obj: Blob | MediaSource) => {
      const url = originalCreate(obj);
      created.add(url);
      return url;
    };
    URL.revokeObjectURL = (url: string) => {
      revoked.add(url);
      return originalRevoke(url);
    };
    (window as unknown as Record<string, unknown>).__urlStats = { created, revoked };
  });
}

/** Tracks the highest number of images that were ever simultaneously "compressing". */
async function instrumentConcurrency(page: Page) {
  await page.evaluate(() => {
    const store = window as unknown as Record<string, number>;
    store.__maxCompressing = 0;
    const sample = () => {
      const count = document.querySelectorAll('[data-status="compressing"]').length;
      if (count > store.__maxCompressing) store.__maxCompressing = count;
    };
    const observer = new MutationObserver(sample);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-status"],
    });
    sample();
  });
}

async function uploadFixtures(page: Page, fixtures: Fixture[]) {
  await page.locator('input[type="file"]').setInputFiles(fixtures.map((f) => f.path));
  await expect(page.getByTestId("file-card")).toHaveCount(fixtures.length);
}

async function waitForStatusCount(page: Page, status: string, count: number) {
  await page.waitForFunction(
    ({ status, count }) =>
      document.querySelectorAll(`[data-status="${status}"]`).length === count,
    { status, count },
    { timeout: 90_000 }
  );
}

test.describe("Batch Image Compressor E2E", () => {
  test.beforeEach(async ({ page }) => {
    await instrumentObjectUrls(page);
    await page.goto("/");
  });


  test("uploads, compresses strictly one at a time, downloads, and clears state", async ({ page }) => {
    const fixtures = writeFixtures(
      Array.from({ length: MAX_FILES }, (_, i) => ({
        name: `noise_${i + 1}.png`,
        width: 600,
        height: 600,
        seed: i + 1,
      }))
    );
    const totalOriginal = fixtures.reduce((sum, f) => sum + f.size, 0);

    await expect(page.getByRole("heading", { name: /Batch Image Compressor/i })).toBeVisible();
    await expect(page.getByLabel("Target size in KB")).toHaveValue(String(FLOOR_KB));

    await uploadFixtures(page, fixtures);
    await expect(page.getByText(/No images yet/i)).toBeHidden();
    await expect(page.locator('[data-status="idle"]')).toHaveCount(MAX_FILES);

    await instrumentConcurrency(page);

    const compressButton = page.getByRole("button", { name: /COMPRESS IMAGES/i });
    const downloadButton = page.getByRole("button", { name: /DOWNLOAD COMPRESSED IMAGES/i });

    await expect(downloadButton).toBeDisabled();
    await compressButton.click();

    // Download must stay locked while compression is in flight.
    await expect(downloadButton).toBeDisabled();
    await expect(compressButton).toBeDisabled();

    await waitForStatusCount(page, "done", MAX_FILES);

    const maxCompressing = await page.evaluate(
      () => (window as unknown as { __maxCompressing: number }).__maxCompressing
    );
    expect(maxCompressing).toBe(1);

    await expect(page.getByText(/All images compressed/i)).toBeVisible();
    await expect(downloadButton).toBeEnabled();

    const downloads: Download[] = [];
    page.on("download", (d) => downloads.push(d));
    await downloadButton.click();
    await expect.poll(() => downloads.length, { timeout: 60_000 }).toBe(MAX_FILES);

    const sizes: number[] = [];
    for (const download of downloads) {
      const path = await download.path();
      sizes.push(statSync(path).size);

      // Every downloaded file must be a real image (JPEG or WEBP), not junk.
      const header = readFileSync(path).subarray(0, 12);
      const isJpeg = header[0] === 0xff && header[1] === 0xd8;
      const isWebp =
        header.toString("ascii", 0, 4) === "RIFF" && header.toString("ascii", 8, 12) === "WEBP";
      expect(isJpeg || isWebp).toBe(true);
    }

    // Compression ran, and every output respects the floor (or is the
    // untouched original when that original was already under the floor).
    const totalCompressed = sizes.reduce((sum, s) => sum + s, 0);
    expect(totalCompressed).toBeLessThan(totalOriginal);
    for (const size of sizes) {
      expect(size).toBeGreaterThanOrEqual(FLOOR_KB * 1024);
      expect(size).toBeLessThan(fixtures[0].size);
    }

    // State was cleared and every object URL the app created was revoked.
    await expect(page.getByText(/Downloads started/i)).toBeVisible();
    await expect(page.getByText(/No images yet/i)).toBeVisible();
    await expect(page.getByTestId("file-card")).toHaveCount(0);
    await expect(page.locator('input[type="file"]')).toBeEnabled();
    await expect(downloadButton).toBeDisabled();

    const stats = await page.evaluate(() => {
      const store = (window as unknown as { __urlStats: { created: Set<string>; revoked: Set<string> } })
        .__urlStats;
      const created = Array.from(store.created);
      const revoked = Array.from(store.revoked);
      return {
        createdCount: created.length,
        leaked: created.filter((url) => !revoked.includes(url)),
      };
    });
    expect(stats.createdCount).toBeGreaterThan(0);
    expect(stats.leaked).toEqual([]);
  });

  test("keeps images at or above the minimum size (floor, not ceiling)", async ({ page }) => {
    const [small] = writeFixtures([{ name: "tiny.png", width: 100, height: 100, seed: 7 }]);

    await uploadFixtures(page, [small]);
    await page.getByRole("button", { name: /COMPRESS IMAGES/i }).click();
    await waitForStatusCount(page, "done", 1);

    const downloads: Download[] = [];
    page.on("download", (d) => downloads.push(d));
    await page.getByRole("button", { name: /DOWNLOAD COMPRESSED IMAGES/i }).click();      await expect.poll(() => downloads.length, { timeout: 30_000 }).toBe(1);

    const downloadedSize = statSync(await downloads[0].path()).size;
    expect(small.size).toBeLessThan(FLOOR_KB * 1024);
    // Already under the floor: the original bytes are served unchanged.
    expect(downloadedSize).toBe(small.size);
  });

  test("preset buttons set the minimum size and keep showing it", async ({ page }) => {
    const input = page.getByLabel("Target size in KB");

    await page.getByRole("button", { name: "200KB" }).click();
    await expect(input).toHaveValue("200");
    await expect(page.getByRole("button", { name: "200KB" })).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: "400KB" }).click();
    await expect(input).toHaveValue("400");
    await expect(page.getByRole("button", { name: "400KB" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "200KB" })).toHaveAttribute("aria-pressed", "false");

    // Manual override still works and stays visible.
    await input.fill("275");
    await expect(input).toHaveValue("275");
    await expect(page.getByText(/275KB minimum per image/i)).toBeVisible();
  });
});

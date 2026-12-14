import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { compressToFloor } from "../src/utils/compress";
import {
  canvasSizeFor,
  createFakeFile,
  installFakeCanvas,
  installFakeImage,
  installFakeObjectUrls,
  type ObjectUrlRecord,
} from "./assets";

describe("compressToFloor", () => {
  const record: ObjectUrlRecord = { created: [], revoked: [] };
  let restoreImage: () => void;
  let restoreCanvas: () => void;
  let restoreUrls: () => void;

  beforeEach(() => {
    record.created = [];
    record.revoked = [];
    restoreImage = installFakeImage();
    restoreCanvas = installFakeCanvas();
    restoreUrls = installFakeObjectUrls(record);
  });

  afterEach(() => {
    restoreCanvas();
    restoreImage();
    restoreUrls();
  });

  it("compresses a large PNG down toward the floor without going under it", async () => {
    const file = createFakeFile("photo_big.png", 700 * 1024, "image/png");
    const floor = 40 * 1024;

    const result = await compressToFloor(file, floor, () => {});

    expect(result.blob.size).toBeGreaterThanOrEqual(floor);
    expect(result.blob.size).toBeLessThan(file.size);
    expect(result.format).toBe("image/webp");
  });

  it("leaves an image untouched when it is already below the floor", async () => {
    const file = createFakeFile("tiny.png", 10 * 1024, "image/png");

    const result = await compressToFloor(file, 40 * 1024, () => {});

    expect(result.blob.size).toBe(file.size);
  });

  it("returns the largest output it can produce when the floor is unreachable", async () => {
    restoreCanvas();
    const model = { minBytes: 1024, maxBytes: 20 * 1024 };
    restoreCanvas = installFakeCanvas(model);

    const file = createFakeFile("photo_big.png", 700 * 1024, "image/png");

    const result = await compressToFloor(file, 100 * 1024, () => {});

    // No quality level reaches the floor, so we keep the biggest blob available.
    expect(result.quality).toBe(0.95);
    expect(result.blob.size).toBe(canvasSizeFor(model, 0.95));
    expect(result.blob.size).toBeLessThan(100 * 1024);
  });

  it("keeps an already-compressed JPEG on the JPEG path", async () => {
    const file = createFakeFile("photo.jpg", 500 * 1024, "image/jpeg");

    const result = await compressToFloor(file, 40 * 1024, () => {});

    expect(result.format).toBe("image/jpeg");
    expect(result.blob.size).toBeGreaterThanOrEqual(40 * 1024);
  });

  it("revokes the object URL it used to load the source image", async () => {
    const file = createFakeFile("photo_big.png", 700 * 1024, "image/png");

    await compressToFloor(file, 40 * 1024, () => {});

    expect(record.created.length).toBeGreaterThan(0);
    expect(record.revoked).toContain(record.created[0]);
  });
});

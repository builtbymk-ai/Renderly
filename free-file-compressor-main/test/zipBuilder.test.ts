import { describe, expect, it } from "vitest";
import { FILE_SPECS } from "../src/utils/transform";
import { buildManifest, ZIP_NAME } from "../src/utils/zipBuilder";

describe("buildManifest", () => {
  const manifest = buildManifest("Acme Labs Brand");

  it("only references icons the kit actually generates", () => {
    const generated = new Set(FILE_SPECS.map((spec) => spec.name));

    for (const icon of manifest.icons) {
      expect(generated.has(icon.src)).toBe(true);
      expect(icon.sizes).toMatch(/^\d+x\d+$/);
    }
  });

  it("keeps a non-empty name and short_name for installability", () => {
    expect(manifest.name).toBe("Acme Labs Brand");
    expect(manifest.short_name).toBe("Acme Labs Br");
    expect(manifest.display).toBe("standalone");
  });

  it("declares a maskable icon", () => {
    expect(manifest.icons.some((icon) => "purpose" in icon && icon.purpose === "maskable")).toBe(true);
  });
});

describe("ZIP_NAME", () => {
  it("is a stable download filename", () => {
    expect(ZIP_NAME).toBe("renderly-brand-kit.zip");
  });
});

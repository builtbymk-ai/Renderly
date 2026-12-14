import { describe, expect, it } from "vitest";
import { computeDrawRect, FILE_SPECS, svgEnvelope } from "../src/utils/transform";

describe("computeDrawRect", () => {
  it("covers a wide box with a square source, overflowing evenly", () => {
    const rect = computeDrawRect(1000, 1000, 1200, 630, "cover");

    expect(rect.width).toBe(1200);
    expect(rect.height).toBe(1200);
    expect(rect.x).toBe(0);
    expect(rect.y).toBe(-285);
  });

  it("contains a square source in a wide box, centring it horizontally", () => {
    const rect = computeDrawRect(1000, 1000, 1200, 630, "contain");

    expect(rect.width).toBe(630);
    expect(rect.height).toBe(630);
    expect(rect.x).toBe(285);
    expect(rect.y).toBe(0);
  });

  it("fills the box exactly, ignoring the source aspect ratio", () => {
    const rect = computeDrawRect(800, 200, 1200, 630, "fill");

    expect(rect).toEqual({ x: 0, y: 0, width: 1200, height: 630 });
  });

  it("centres a wide logo vertically when contained", () => {
    const rect = computeDrawRect(800, 200, 400, 400, "contain");

    expect(rect.width).toBe(400);
    expect(rect.height).toBe(100);
    expect(rect.y).toBe(150);
  });

  it("insets by the padding fraction of the short edge", () => {
    const rect = computeDrawRect(1000, 1000, 512, 512, "contain", 0.1);

    expect(rect.x).toBeCloseTo(51.2);
    expect(rect.y).toBeCloseTo(51.2);
    expect(rect.width).toBeCloseTo(409.6);
    expect(rect.height).toBeCloseTo(409.6);
  });

  it("clamps padding so the box never collapses", () => {
    const rect = computeDrawRect(1000, 1000, 100, 100, "contain", 5);

    expect(rect.width).toBeCloseTo(10);
    expect(rect.height).toBeCloseTo(10);
  });
});

describe("svgEnvelope", () => {
  it("wraps the png payload in a sized svg document", () => {
    const svg = svgEnvelope("AAEC", 64);

    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('width="64"');
    expect(svg).toContain('viewBox="0 0 64 64"');
    expect(svg).toContain("data:image/png;base64,AAEC");
  });
});

describe("FILE_SPECS", () => {
  it("has a unique filename for every entry", () => {
    const names = FILE_SPECS.map((spec) => spec.name);

    expect(new Set(names).size).toBe(names.length);
  });

  it("emits exactly the 24 documented image files", () => {
    expect(FILE_SPECS).toHaveLength(24);
    expect(FILE_SPECS.map((spec) => spec.name)).not.toContain("favicon.ico");
    expect(FILE_SPECS.map((spec) => spec.name)).not.toContain("site.webmanifest");
  });

  it("only declares real pixel dimensions and output formats", () => {
    for (const spec of FILE_SPECS) {
      expect(Number.isInteger(spec.width)).toBe(true);
      expect(Number.isInteger(spec.height)).toBe(true);
      expect(spec.width).toBeGreaterThan(0);
      expect(spec.height).toBeGreaterThan(0);
      expect(["image/png", "image/jpeg", "image/webp"]).toContain(spec.format);
    }
  });
});

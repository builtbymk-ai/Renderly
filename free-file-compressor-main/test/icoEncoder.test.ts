import { describe, expect, it } from "vitest";
import { encodeIco } from "../src/utils/icoEncoder";

function bytesOf(blob: Blob): Promise<Uint8Array> {
  return blob.arrayBuffer().then((buffer) => new Uint8Array(buffer));
}

describe("encodeIco", () => {
  it("writes the icon directory and both entries at the right offsets", async () => {
    const blob = encodeIco([
      { size: 16, png: new Uint8Array([1, 2, 3]).buffer },
      { size: 256, png: new Uint8Array([4, 5]).buffer },
    ]);
    const bytes = await bytesOf(blob);
    const view = new DataView(bytes.buffer);

    expect(blob.type).toBe("image/x-icon");
    expect(bytes).toHaveLength(6 + 16 * 2 + 5);
    expect(view.getUint16(0, true)).toBe(0); // reserved
    expect(view.getUint16(2, true)).toBe(1); // icon
    expect(view.getUint16(4, true)).toBe(2); // entry count

    // First entry: 16x16, 3 payload bytes at offset 38.
    expect(bytes[6]).toBe(16);
    expect(bytes[7]).toBe(16);
    expect(view.getUint16(10, true)).toBe(1); // planes
    expect(view.getUint16(12, true)).toBe(32); // bits per pixel
    expect(view.getUint32(14, true)).toBe(3);
    expect(view.getUint32(18, true)).toBe(38);

    // Second entry: 256 is encoded as 0, payload starts after the first.
    expect(bytes[22]).toBe(0);
    expect(bytes[23]).toBe(0);
    expect(view.getUint32(30, true)).toBe(2);
    expect(view.getUint32(34, true)).toBe(41);

    expect([...bytes.slice(38, 41)]).toEqual([1, 2, 3]);
    expect([...bytes.slice(41, 43)]).toEqual([4, 5]);
  });

  it("handles a single entry", async () => {
    const blob = encodeIco([{ size: 32, png: new Uint8Array([9]).buffer }]);
    const bytes = await bytesOf(blob);
    const view = new DataView(bytes.buffer);

    expect(view.getUint16(4, true)).toBe(1);
    expect(bytes[6]).toBe(32);
    expect(view.getUint32(18, true)).toBe(22);
    expect(bytes[22]).toBe(9);
  });
});

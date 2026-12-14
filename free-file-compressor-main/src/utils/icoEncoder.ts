/**
 * Minimal .ico writer: ICONDIR header + one ICONDIRENTRY per size, each payload
 * a PNG (supported by Windows Vista and everything newer).
 */

export interface IcoEntry {
  /** Square edge length in pixels. 256 is encoded as 0, per the ICO spec. */
  size: number;
  png: ArrayBuffer;
}

const HEADER_BYTES = 6;
const ENTRY_BYTES = 16;

export function encodeIco(entries: IcoEntry[]): Blob {
  const dataOffset = HEADER_BYTES + ENTRY_BYTES * entries.length;
  const total = entries.reduce((sum, entry) => sum + entry.png.byteLength, dataOffset);

  const buffer = new ArrayBuffer(total);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type: 1 = icon
  view.setUint16(4, entries.length, true);

  let offset = dataOffset;
  entries.forEach((entry, index) => {
    const at = HEADER_BYTES + index * ENTRY_BYTES;
    const dimension = entry.size >= 256 ? 0 : entry.size;

    bytes[at] = dimension;
    bytes[at + 1] = dimension;
    bytes[at + 2] = 0; // palette colours
    bytes[at + 3] = 0; // reserved
    view.setUint16(at + 4, 1, true); // colour planes
    view.setUint16(at + 6, 32, true); // bits per pixel
    view.setUint32(at + 8, entry.png.byteLength, true);
    view.setUint32(at + 12, offset, true);

    bytes.set(new Uint8Array(entry.png), offset);
    offset += entry.png.byteLength;
  });

  return new Blob([buffer], { type: "image/x-icon" });
}

export interface CompressionSummary {
  /** Uploads in the batch, compressed or not. */
  total: number;
  /** Pairs that actually produced a blob, in upload order. */
  entries: [File, Blob][];
  before: number;
  after: number;
  savedPercent: number;
  /** True once at least one image finished compressing successfully. */
  ready: boolean;
}

/** The one derivation of batch totals, shared by the strip and the step rail. */
export function summarizeCompression(
  files: File[],
  compressed: Map<File, Blob | null>
): CompressionSummary {
  const entries = files
    .map((file) => [file, compressed.get(file) ?? null] as const)
    .filter((entry): entry is readonly [File, Blob] => entry[1] != null)
    .map((entry) => [entry[0], entry[1]] as [File, Blob]);

  const before = entries.reduce((sum, [file]) => sum + file.size, 0);
  const after = entries.reduce((sum, [, blob]) => sum + blob.size, 0);

  return {
    total: files.length,
    entries,
    before,
    after,
    savedPercent: before > 0 ? Math.round((1 - after / before) * 100) : 0,
    ready: entries.length > 0,
  };
}

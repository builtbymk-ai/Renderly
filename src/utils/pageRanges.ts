export interface ParsedRanges {
  /** Sorted, de-duplicated, in-range page numbers. Empty when nothing matched. */
  pages: number[];
  /** Tokens the user typed that could not be used, for an inline warning. */
  invalid: string[];
}

/**
 * Reads a page range like "1-3, 7" or an empty field (= every page).
 * En dashes are accepted because people paste them from documents.
 */
export function parsePageRanges(input: string, pageCount: number): ParsedRanges {
  const trimmed = input.trim();
  if (trimmed === "" || trimmed.toLowerCase() === "all") {
    return { pages: range(1, pageCount), invalid: [] };
  }

  // Glue "1 - 3" back together before splitting on commas and spaces.
  const normalized = trimmed.replace(/(\d)\s*[-–—]\s*(?=\d)/g, "$1-");
  const pages = new Set<number>();
  const invalid: string[] = [];

  for (const token of normalized.split(/[,;\s]+/)) {
    if (!token) continue;
    const match = /^(\d+)(?:-(\d+))?$/.exec(token);
    if (!match) {
      invalid.push(token);
      continue;
    }

    const from = Number(match[1]);
    const to = match[2] ? Number(match[2]) : from;
    if (from < 1 || to < 1 || from > pageCount || to > pageCount || from > to) {
      invalid.push(token);
      continue;
    }

    for (let page = from; page <= to; page++) pages.add(page);
  }

  return { pages: [...pages].sort((a, b) => a - b), invalid };
}

function range(from: number, to: number): number[] {
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);
}

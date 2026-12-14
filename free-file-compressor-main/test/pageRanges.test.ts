import { describe, expect, it } from "vitest";
import { parsePageRanges } from "../src/utils/pageRanges";

describe("parsePageRanges", () => {
  it("treats a blank field as every page", () => {
    expect(parsePageRanges("", 4)).toEqual({ pages: [1, 2, 3, 4], invalid: [] });
    expect(parsePageRanges("   ", 4).pages).toEqual([1, 2, 3, 4]);
    expect(parsePageRanges("all", 3).pages).toEqual([1, 2, 3]);
  });

  it("reads ranges, single pages and mixed spacing", () => {
    expect(parsePageRanges("1-3, 7", 10).pages).toEqual([1, 2, 3, 7]);
    expect(parsePageRanges("2,4 , 6", 10).pages).toEqual([2, 4, 6]);
    expect(parsePageRanges("5 - 7", 10).pages).toEqual([5, 6, 7]);
  });

  it("accepts en dashes pasted from documents", () => {
    expect(parsePageRanges("2–4", 10).pages).toEqual([2, 3, 4]);
  });

  it("sorts and de-duplicates overlapping ranges", () => {
    expect(parsePageRanges("5,1-3,2-4", 10).pages).toEqual([1, 2, 3, 4, 5]);
  });

  it("reports tokens it cannot use instead of guessing", () => {
    expect(parsePageRanges("1-99, abc, 0, 4-2, 3", 5)).toEqual({
      pages: [3],
      invalid: ["1-99", "abc", "0", "4-2"],
    });
  });

  it("returns nothing when every token is unusable", () => {
    expect(parsePageRanges("99", 5)).toEqual({ pages: [], invalid: ["99"] });
  });

  it("cannot produce pages for an empty document", () => {
    expect(parsePageRanges("", 0)).toEqual({ pages: [], invalid: [] });
  });
});

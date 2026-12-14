import { describe, expect, it } from "vitest";
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  ha,
  pcm,
  translations,
  type LanguageCode,
  type TranslationKey,
} from "../src/i18n/translations";

const codes = Object.keys(translations) as LanguageCode[];
const enKeys = Object.keys(translations.en) as TranslationKey[];

/** Languages other than English, keyed by their raw (unmerged) dictionaries. */
const overrides: Record<Exclude<LanguageCode, "en">, Partial<Record<TranslationKey, string>>> = {
  pcm,
  ha,
};

/**
 * Keys that still fall back to English.
 *
 * The point of this list is that it has to be edited on purpose: a new English
 * key fails the coverage test until it is either translated or added here, and
 * a finished translation fails it until the key is removed. Silently shipping
 * English strings under a Hausa label is what we want to catch.
 */
const pending: Record<Exclude<LanguageCode, "en">, TranslationKey[]> = {
  pcm: [
    "modeAria",
    "modeCompress",
    "modeBrandKit",
    "bkStep1Label",
    "bkStep1Title",
    "bkStep1Help",
    "bkUploadCta",
    "bkUploadReplace",
    "bkUploadRemove",
    "bkUploadHint",
    "bkUploadAria",
    "bkMinSizeHint",
    "bkStep2Label",
    "bkStep2Title",
    "bkStep2Help",
    "bkGenerateButton",
    "bkGenerateHint",
    "bkUploadFirstHint",
    "bkGeneratingFile",
    "bkGeneratingCount",
    "bkBuildError",
    "bkStep3Label",
    "bkStep3Title",
    "bkStep3Help",
    "bkDownloadButton",
    "bkFilesCount",
    "bkPrivacyNote",
    "downloadPartial",
    "maxFilesBadge",
    "cancelButton",
    "stoppedHint",
    "batchComplete",
    "batchFailed",
    "retryFile",
    "retryFileAria",
    "retryFailed",
  ],
  ha: [
    "modeAria",
    "modeCompress",
    "modeBrandKit",
    "bkStep1Label",
    "bkStep1Title",
    "bkStep1Help",
    "bkUploadCta",
    "bkUploadReplace",
    "bkUploadRemove",
    "bkUploadHint",
    "bkUploadAria",
    "bkMinSizeHint",
    "bkStep2Label",
    "bkStep2Title",
    "bkStep2Help",
    "bkGenerateButton",
    "bkGenerateHint",
    "bkUploadFirstHint",
    "bkGeneratingFile",
    "bkGeneratingCount",
    "bkBuildError",
    "bkStep3Label",
    "bkStep3Title",
    "bkStep3Help",
    "bkDownloadButton",
    "bkFilesCount",
    "bkPrivacyNote",
    "downloadPartial",
    "maxFilesBadge",
    "cancelButton",
    "stoppedHint",
    "batchComplete",
    "batchFailed",
    "retryFile",
    "retryFileAria",
    "retryFailed",
  ],
};

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

describe("i18n dictionary", () => {
  it("defaults to English (US)", () => {
    expect(DEFAULT_LANGUAGE).toBe("en");
    expect(LANGUAGES[0].code).toBe("en");
  });

  it("exposes metadata for every supported language", () => {
    expect(LANGUAGES.map((item) => item.code).sort()).toEqual([...codes].sort());
    for (const language of LANGUAGES) {
      expect(language.label.length).toBeGreaterThan(0);
      expect(language.short.length).toBeGreaterThan(0);
      expect(language.htmlLang.length).toBeGreaterThan(0);
    }
  });

  it("translates every key or leaves it on the pending list", () => {
    for (const [code, dictionary] of Object.entries(overrides)) {
      const missing = enKeys.filter((key) => !(key in dictionary));
      expect(missing.sort(), `${code} coverage`).toEqual([...pending[code as "pcm" | "ha"]].sort());
    }
  });

  it("only overrides keys that English actually defines", () => {
    for (const [code, dictionary] of Object.entries(overrides)) {
      const unknown = Object.keys(dictionary).filter((key) => !enKeys.includes(key as TranslationKey));
      expect(unknown, `${code} has stale keys`).toEqual([]);
    }
  });

  it("serves a complete dictionary for every language", () => {
    for (const code of codes) {
      expect(Object.keys(translations[code]).sort(), `${code} key mismatch`).toEqual([...enKeys].sort());
    }
  });

  it("has no empty strings", () => {
    for (const code of codes) {
      for (const key of enKeys) {
        expect(translations[code][key].trim().length, `${code}.${key}`).toBeGreaterThan(0);
      }
    }
  });

  it("keeps interpolation placeholders identical across languages", () => {
    for (const code of codes) {
      for (const key of enKeys) {
        expect(placeholders(translations[code][key]), `${code}.${key}`).toEqual(
          placeholders(translations.en[key])
        );
      }
    }
  });

  it("does not duplicate the English text it is replacing", () => {
    for (const [code, dictionary] of Object.entries(overrides)) {
      const identical = enKeys.filter(
        (key) => dictionary[key] !== undefined && dictionary[key] === translations.en[key]
      );
      // Some keys legitimately match (e.g. "Step 1"), but most should differ.
      expect(identical.length, `${code} is mostly English`).toBeLessThan(enKeys.length / 2);
    }
  });
});

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  translations,
  type LanguageCode,
  type TranslationKey,
} from "./translations";

type Vars = Record<string, string | number>;

interface I18nValue {
  language: LanguageCode;
  setLanguage: (code: LanguageCode) => void;
  /** Translate a key, replacing any {placeholders} with the given vars. */
  t: (key: TranslationKey, vars?: Vars) => string;
  /** html lang attribute for the active language (en / pcm / ha). */
  htmlLang: string;
}

const I18nContext = createContext<I18nValue | undefined>(undefined);

function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match
  );
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Intentionally in-memory only: English (US) is always the active language
  // on a fresh page load.
  const [language, setLanguage] = useState<LanguageCode>(DEFAULT_LANGUAGE);

  const t = useCallback(
    (key: TranslationKey, vars?: Vars) => interpolate(translations[language][key], vars),
    [language]
  );

  const htmlLang = useMemo(
    () => LANGUAGES.find((item) => item.code === language)?.htmlLang ?? "en",
    [language]
  );

  useEffect(() => {
    document.documentElement.lang = htmlLang;
  }, [htmlLang]);

  const value = useMemo<I18nValue>(
    () => ({ language, setLanguage, t, htmlLang }),
    [language, t, htmlLang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used within a LanguageProvider");
  return context;
}

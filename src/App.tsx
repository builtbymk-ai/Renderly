import { CompressorApp } from "./components/CompressorApp";
import { ColorModeProvider } from "./hooks/useColorMode";
import { LanguageProvider, useI18n } from "./i18n/LanguageContext";
import { ColorModeToggle } from "./components/ColorModeToggle";
import { LanguageWidget } from "./components/LanguageWidget";
import { ModeSwitch, type AppMode } from "./components/ModeSwitch";
import { SafeAreaProvider } from "./components/SafeAreaProvider";
import { lazy, Suspense, useMemo, useState } from "react";
import { nanoid } from "nanoid";

/** Split out so compressor users never download JSZip. */
const BrandKitApp = lazy(() =>
  import("./components/BrandKitApp").then((module) => ({ default: module.BrandKitApp }))
);

/** Split out so nobody downloads a PDF engine to compress a photo. */
const ConvertApp = lazy(() =>
  import("./components/ConvertApp").then((module) => ({ default: module.ConvertApp }))
);

/** Lazy modes load a chunk; show the page shape instead of an empty screen. */
function LoadingPanel() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 sm:pt-8" aria-busy="true">
      <div className="mb-5 h-4 w-52 animate-pulse rounded bg-[var(--color-surface-2)] motion-reduce:animate-none" />
      <div className="h-40 animate-pulse rounded-2xl bg-[var(--color-surface-2)] motion-reduce:animate-none" />
      <div className="mt-3 h-56 animate-pulse rounded-2xl bg-[var(--color-surface-2)] motion-reduce:animate-none" />
    </main>
  );
}

function AppFooter() {
  const { t } = useI18n();

  return (
    <footer className="mt-12 border-t border-[var(--color-line)]">
      <div className="mx-auto flex max-w-3xl flex-col gap-2 px-4 py-6 text-[12.5px] text-[var(--color-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="flex items-center gap-1.5">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" aria-hidden fill="none">
            <path
              d="M12 3l7 3v5c0 4.4-3 8.3-7 10-4-1.7-7-5.6-7-10V6z"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </svg>
          {t("appTitle")} — {t("privacyBadge")}
        </p>
        <a
          href="https://x.com/builtbymk"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1.5 self-start transition-colors hover:text-[var(--color-ink)] sm:min-h-0 sm:self-auto"
        >
          Built by
          <span className="font-medium text-[var(--color-ink-2)] underline decoration-[var(--color-border)] underline-offset-4">
            BuiltbyMK
          </span>
          <svg viewBox="0 0 24 24" className="h-3 w-3" aria-hidden fill="currentColor">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.713 6.231z" />
          </svg>
        </a>
      </div>
    </footer>
  );
}

interface HeaderShellProps {
  mode: AppMode;
  onModeChange: (next: AppMode) => void;
}

function HeaderShell({ mode, onModeChange }: HeaderShellProps) {
  const { t } = useI18n();

  // Pinned on desktop only: on a phone the two-row header plus the action dock
  // would eat a third of the screen, so it scrolls away.
  return (
    <header className="app-header relative z-40 border-b border-[var(--color-line)] sm:sticky sm:top-0">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        {/*
          Phones get two rows — identity and theme on the first, the whole-width
          tab control on the second — so nothing can squeeze the wordmark. From
          sm up the same three groups share one row.
        */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 sm:flex-nowrap sm:py-3">
          <div className="order-1 flex min-w-0 flex-1 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent)] text-[var(--color-on-accent)]">
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
                <path d="M4 4h16v12H4z" />
                <path d="M4 16h16v4H4z" opacity="0.55" />
              </svg>
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-[17px] font-semibold leading-tight text-[var(--color-ink)]">
                {t("appTitle")}
              </h1>
              <p className="hidden max-w-[46ch] truncate text-[12px] leading-tight text-[var(--color-muted)] sm:block">
                {t("appTagline")}
              </p>
            </div>
          </div>

          <div className="order-2 shrink-0 sm:order-3">
            <ColorModeToggle />
          </div>

          <div className="order-3 w-full sm:order-2 sm:w-auto sm:shrink-0">
            <ModeSwitch mode={mode} onChange={onModeChange} />
          </div>
        </div>
      </div>
    </header>
  );
}

export default function App() {
  const early = useMemo(() => nanoid(), [nanoid]);
  const [mode, setMode] = useState<AppMode>("compress");

  return (
    <ColorModeProvider>
      <SafeAreaProvider early={early}>
        <LanguageProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--color-surface)] focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--color-ink)] focus:shadow-lg"
          >
            Skip to content
          </a>
          <LanguageWidget />
          <HeaderShell mode={mode} onModeChange={setMode} />
          <div key={mode} className="mode-in">
            {mode === "compress" ? (
              <CompressorApp />
            ) : mode === "brandkit" ? (
              <Suspense fallback={<LoadingPanel />}>
                <BrandKitApp />
              </Suspense>
            ) : (
              <Suspense fallback={<LoadingPanel />}>
                <ConvertApp />
              </Suspense>
            )}
          </div>
          <AppFooter />
        </LanguageProvider>
      </SafeAreaProvider>
    </ColorModeProvider>
  );
}

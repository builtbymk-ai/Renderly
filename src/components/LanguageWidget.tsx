import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/LanguageContext";
import { LANGUAGES, type LanguageCode } from "../i18n/translations";

/** Appears 1s after load, then folds away after 3s of no interaction. */
const APPEAR_DELAY_MS = 1000;
const AUTO_FOLD_MS = 3000;
const PANEL_WIDTH = 320;

export function LanguageWidget() {
  const { language, setLanguage, t } = useI18n();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  // Keeps the panel visible while it animates out (visibility would otherwise
  // cut the fold animation off instantly).
  const [visible, setVisible] = useState(false);
  const foldTimer = useRef<number | null>(null);

  const cancelAutoFold = useCallback(() => {
    if (foldTimer.current !== null) {
      window.clearTimeout(foldTimer.current);
      foldTimer.current = null;
    }
  }, []);

  const scheduleAutoFold = useCallback(() => {
    cancelAutoFold();
    foldTimer.current = window.setTimeout(() => setOpen(false), AUTO_FOLD_MS);
  }, [cancelAutoFold]);

  // Slide out once, 1s after mount.
  useEffect(() => {
    const id = window.setTimeout(() => setOpen(true), APPEAR_DELAY_MS);
    return () => window.clearTimeout(id);
  }, []);

  // While open, fold back unless the user interacts within 3s.
  useEffect(() => {
    if (!open) {
      cancelAutoFold();
      return;
    }
    scheduleAutoFold();
    return cancelAutoFold;
  }, [open, scheduleAutoFold, cancelAutoFold]);

  // Visibility lags the close so the fold animation can play out.
  useEffect(() => {
    if (open) {
      setVisible(true);
      return;
    }
    const id = window.setTimeout(() => setVisible(false), reduceMotion ? 200 : 340);
    return () => window.clearTimeout(id);
  }, [open, reduceMotion]);

  useEffect(() => cancelAutoFold, [cancelAutoFold]);

  const foldNow = useCallback(() => {
    cancelAutoFold();
    setOpen(false);
  }, [cancelAutoFold]);

  const chooseLanguage = useCallback(
    (code: LanguageCode) => {
      setLanguage(code);
      foldNow();
    },
    [setLanguage, foldNow]
  );

  const active = LANGUAGES.find((item) => item.code === language) ?? LANGUAGES[0];
  const slideTransition = reduceMotion
    ? { duration: 0.18 }
    : { type: "spring" as const, stiffness: 280, damping: 30 };

  return (
    <div
      className="pointer-events-none fixed right-0 top-1/2 z-50 -translate-y-1/2"
      onKeyDown={(event) => {
        if (event.key === "Escape") foldNow();
      }}
    >
      <motion.section
        id="language-panel"
        role="region"
        aria-label={t("widgetTitle")}
        aria-hidden={!open}
        data-testid="language-panel"
        data-open={open ? "true" : "false"}
        initial={false}
        animate={
          reduceMotion ? { opacity: open ? 1 : 0 } : { x: open ? 0 : PANEL_WIDTH, opacity: open ? 1 : 0 }
        }
        transition={slideTransition}
        onMouseEnter={scheduleAutoFold}
        onMouseMove={scheduleAutoFold}
        onFocusCapture={scheduleAutoFold}
        className={[
          "panel w-[min(15rem,86vw)] rounded-l-2xl border-y border-l border-[var(--panel-border)] p-4",
          visible ? "visible" : "invisible",
          open ? "pointer-events-auto" : "pointer-events-none",
        ].join(" ")}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 text-[var(--color-muted)]"
              aria-hidden
              fill="none"
            >
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
              <path
                d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"
                stroke="currentColor"
                strokeWidth="1.4"
              />
            </svg>
            <div>
              <p className="text-[13px] font-semibold text-[var(--color-ink)]">{t("widgetTitle")}</p>
              <p className="text-[12px] text-[var(--color-muted)]">{active.label}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={foldNow}
            aria-label={t("widgetClose")}
            data-testid="language-close"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--color-muted)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-ink)]"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden>
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="mt-3 grid gap-1" role="group" aria-label={t("widgetAria")}>
          {LANGUAGES.map((item) => {
            const isActive = item.code === language;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => chooseLanguage(item.code)}
                aria-pressed={isActive}
                data-testid={`language-option-${item.code}`}
                className={[
                  "flex min-h-[44px] items-center gap-3 rounded-lg px-2.5 text-left text-[13px] transition-colors",
                  isActive
                    ? "bg-[var(--color-accent)]/10 font-medium text-[var(--color-ink)]"
                    : "text-[var(--color-ink-2)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-ink)]",
                ].join(" ")}
              >
                <span className="num w-5 text-[11px] uppercase text-[var(--color-muted)]" aria-hidden>
                  {item.short}
                </span>
                <span className="flex-1">{item.label}</span>
                {isActive && (
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[var(--color-accent)]" fill="none" aria-hidden>
                    <path
                      d="M5 12.5l4.5 4.5L19 7"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </motion.section>

      <motion.button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("widgetAria")}
        aria-expanded={open}
        aria-controls="language-panel"
        data-testid="language-icon"
        initial={false}
        animate={
          reduceMotion ? { opacity: open ? 0 : 1 } : { x: open ? 64 : 0, opacity: open ? 0 : 1 }
        }
        transition={slideTransition}
        className={[
          "panel absolute right-0 top-1/2 flex h-12 w-10 -translate-y-1/2 items-center justify-center rounded-l-xl border-y border-l border-[var(--panel-border)] transition-colors",
          open
            ? "pointer-events-none"
            : "pointer-events-auto hover:bg-[var(--color-accent)]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]",
        ].join(" ")}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-[var(--color-ink-2)]" aria-hidden fill="none">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </svg>
        <span className="num absolute -bottom-1 -right-0.5 rounded-full bg-[var(--color-accent)] px-1 py-px text-[9px] font-medium uppercase text-[var(--color-on-accent)]">
          {active.short}
        </span>
      </motion.button>
    </div>
  );
}

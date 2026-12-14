import { motion, useReducedMotion } from "framer-motion";
import type { KeyboardEvent } from "react";
import { useI18n } from "../i18n/LanguageContext";

export type AppMode = "compress" | "brandkit" | "convert";

const MODES: { id: AppMode; labelKey: "modeCompress" | "modeBrandKit" | "modeConvert" }[] = [
  { id: "compress", labelKey: "modeCompress" },
  { id: "brandkit", labelKey: "modeBrandKit" },
  { id: "convert", labelKey: "modeConvert" },
];

interface ModeSwitchProps {
  mode: AppMode;
  onChange: (next: AppMode) => void;
}

/** Segmented control switching between the three tools. */
export function ModeSwitch({ mode, onChange }: ModeSwitchProps) {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (direction === 0) return;
    event.preventDefault();
    const current = MODES.findIndex((item) => item.id === mode);
    const next = MODES[(current + direction + MODES.length) % MODES.length];
    onChange(next.id);
    document.getElementById(`mode-tab-${next.id}`)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={t("modeAria")}
      onKeyDown={handleKeyDown}
      className="flex w-full rounded-xl border border-[var(--color-border)] p-0.5 sm:w-auto"
    >
      {MODES.map((item) => {
        const active = item.id === mode;
        return (
          <button
            key={item.id}
            id={`mode-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.id)}
            className="relative flex min-h-[44px] flex-1 items-center justify-center rounded-[9px] px-2 py-1.5 text-[13px] font-medium transition-colors sm:min-h-8 sm:flex-none sm:px-3.5"
          >
            {active && (
              <motion.span
                layoutId="mode-switch-pill"
                className="absolute inset-0 rounded-[9px] bg-[var(--color-accent)]"
                transition={
                  reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 32 }
                }
              />
            )}
            <span
              className={[
                "relative z-10 whitespace-nowrap",
                active
                  ? "text-[var(--color-on-accent)]"
                  : "text-[var(--color-muted)] transition-colors hover:text-[var(--color-ink)]",
              ].join(" ")}
            >
              {t(item.labelKey)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

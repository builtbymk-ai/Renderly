import { motion, useReducedMotion } from "framer-motion";
import { useColorMode } from "../hooks/useColorMode";
import { useI18n } from "../i18n/LanguageContext";

/**
 * Theme switch: a sliding pill with a sun/moon track and a localized label
 * (Hausa: Duhu / Hake). The label hides on the narrowest phones so the wordmark
 * keeps its room.
 */
export function ColorModeToggle() {
  const { mode, toggle } = useColorMode();
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const isDark = mode === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggle}
      aria-label={isDark ? t("toggleAriaLight") : t("toggleAriaDark")}
      data-testid="color-mode-toggle"
      className="panel inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1 pr-2.5 transition-colors hover:border-[var(--color-ink-3)] sm:min-h-9"
    >
      <span className="relative flex h-6 w-11 items-center justify-between rounded-full bg-[var(--color-surface-2)] px-1.5">
        <motion.span
          aria-hidden
          className="absolute left-1 top-1 h-4 w-4 rounded-full bg-[var(--color-accent)]"
          animate={{ x: isDark ? 20 : 0, scale: reduceMotion ? 1 : [1, 1.12, 1] }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 420, damping: 30, scale: { duration: 0.3 } }
          }
        />
      </span>
      <span className="hidden text-[12px] font-semibold text-[var(--color-ink)] min-[380px]:inline">
        {isDark ? t("toggleDark") : t("toggleLight")}
      </span>
    </button>
  );
}

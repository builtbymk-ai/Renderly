import { motion, useReducedMotion } from "framer-motion";
import { useI18n } from "../i18n/LanguageContext";
import type { BuildProgress } from "../utils/zipBuilder";

/** Live progress while the kit is rendered, one file at a time. */
export function GenerateProgress({ progress }: { progress: BuildProgress }) {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const percent = Math.round((progress.done / progress.total) * 100);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[13px]">
        <span className="truncate text-[var(--color-ink-2)]" aria-live="polite">
          {t("bkGeneratingFile", { name: progress.name })}
        </span>
        <span className="num shrink-0 text-[var(--color-muted)]">{percent}%</span>
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={t("bkGeneratingCount", { done: progress.done, total: progress.total })}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--color-surface-2)]"
      >
        <motion.div
          className="h-full rounded-full bg-[var(--color-accent)]"
          animate={{ width: `${percent}%` }}
          transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 220, damping: 32 }}
        />
      </div>

      <p className="num mt-1.5 text-[11.5px] text-[var(--color-muted)]">
        {t("bkGeneratingCount", { done: progress.done, total: progress.total })}
      </p>
    </div>
  );
}

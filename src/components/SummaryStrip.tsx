import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useState } from "react";
import { useI18n } from "../i18n/LanguageContext";
import { formatSize } from "../utils/formatSize";
import type { CompressionSummary } from "../utils/summary";
import { primaryControl, textControl } from "./primaryControl";

interface SummaryStripProps {
  summary: CompressionSummary;
  /** How many uploads failed, so a partial download can say what it skips. */
  failed: number;
  /** Set while a batch runs: retry and download wait for it to finish. */
  busy: boolean;
  onRetryFailed: () => void;
  onFullReset: () => void;
}

/** Batch totals plus the one download action. */
export function SummaryStrip({ summary, failed, busy, onRetryFailed, onFullReset }: SummaryStripProps) {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const [downloading, setDownloading] = useState(false);
  const [done, setDone] = useState(false);

  const disabled = downloading || busy || !summary.ready;

  const startDownloads = useCallback(async () => {
    if (downloading || summary.entries.length === 0) return;

    setDownloading(true);
    setDone(false);

    // Trigger one download at a time so browsers do not drop simultaneous saves.
    const createdUrls: string[] = [];
    for (const [file, blob] of summary.entries) {
      const url = URL.createObjectURL(blob);
      createdUrls.push(url);
      const a = document.createElement("a");
      a.href = url;
      a.download = sanitizedName(file.name, blob.type);
      document.body.appendChild(a);
      a.click();
      a.remove();
      await sleep(250);
    }

    // Revoking in the click tick aborts the save in Safari/Firefox, so hold the
    // blob URLs for a beat after the last click.
    window.setTimeout(() => {
      for (const url of createdUrls) URL.revokeObjectURL(url);
    }, 1_000);

    setDownloading(false);
    setDone(true);

    // Revoke every remaining object URL (thumbnails, any leftovers) and clear
    // all app state so nothing is retained in memory.
    onFullReset();
  }, [downloading, summary.entries, onFullReset]);

  const resetAfterDownload = useCallback(() => {
    onFullReset();
    setDone(false);
  }, [onFullReset]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        {summary.ready ? (
          /* The one authored moment in the flow: the totals settle in when
             results land. Reduced motion jumps straight to the final frame. */
          <motion.p
            key="ready"
            initial={reduceMotion ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.32, ease: "easeOut" }}
            className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[14px] text-[var(--color-ink)]"
          >
            <span className="num">{formatSize(summary.before)}</span>
            <span className="text-[var(--color-muted)]">→</span>
            <span className="num font-medium">{formatSize(summary.after)}</span>
            <span className="num text-[12.5px] font-semibold text-[var(--color-accent)]">
              −{summary.savedPercent}%
            </span>
          </motion.p>
        ) : (
          <p className="text-[12.5px] leading-snug text-[var(--color-muted)]">
            {summary.total === 0 ? t("noCompressedYet") : t("downloadLocked")}
          </p>
        )}

        {summary.ready && failed > 0 && !done && (
          <p className="flex flex-wrap items-baseline gap-x-2 text-[12.5px] leading-snug text-[var(--color-warn)]">
            {t("downloadPartial", { count: failed })}
            <button
              type="button"
              onClick={onRetryFailed}
              disabled={busy}
              className="inline-flex min-h-[28px] items-center font-medium underline underline-offset-2 transition-opacity hover:opacity-80 disabled:opacity-50"
            >
              {t("retryFailed")}
            </button>
          </p>
        )}

        {!summary.ready && failed > 0 && (
          <p className="flex flex-wrap items-baseline gap-x-2 text-[12.5px] leading-snug text-[var(--color-warn)]">
            {t("batchFailed", { count: failed, total: summary.total })}
            <button
              type="button"
              onClick={onRetryFailed}
              disabled={busy}
              className="inline-flex min-h-[28px] items-center font-medium underline underline-offset-2 transition-opacity hover:opacity-80 disabled:opacity-50"
            >
              {t("retryFailed")}
            </button>
          </p>
        )}

        {done && (
          <p className="text-[12.5px] leading-snug text-[var(--color-success)]" aria-live="polite">
            {t("downloadsStarted")}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3">
        {downloading && (
          <span className="text-[12.5px] text-[var(--color-muted)]" aria-live="polite">
            {t("downloadingCount", { count: summary.entries.length })}
          </span>
        )}

        {done && (
          <button type="button" onClick={resetAfterDownload} className={textControl()}>
            {t("clearAndStartOver")}
          </button>
        )}

        <button
          type="button"
          onClick={startDownloads}
          disabled={disabled}
          className={primaryControl(disabled)}
        >
          {downloading ? (
            <svg viewBox="0 0 24 24" className="h-4 w-4 animate-spin" aria-hidden fill="none">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.3" />
              <path
                d="M12 2a10 10 0 019.95 9"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden fill="none">
              <path
                d="M12 3v12m0 0l-4-4m4 4l4-4M5 17v2a2 2 0 002 2h10a2 2 0 002-2v-2"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
          {t("downloadButton")}
        </button>
      </div>
    </div>
  );
}

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/png": "png",
};

function sanitizedName(name: string, mime: string): string {
  const fallbackExt = name.includes(".") ? name.slice(name.lastIndexOf(".") + 1) : "jpg";
  const ext = EXTENSIONS[mime] ?? fallbackExt;
  const base = name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_");
  return `${base}_compressed.${ext}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

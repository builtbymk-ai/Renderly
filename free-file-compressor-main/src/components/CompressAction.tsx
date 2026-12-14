import { useI18n } from "../i18n/LanguageContext";
import { primaryControl, textControl, quietControl } from "./primaryControl";

export type FileStatus = "idle" | "compressing" | "done" | "error";

interface CompressActionProps {
  /** How many images this press would compress. */
  count: number;
  /** Whether any image is uploaded, so the state hint survives a finished batch. */
  hasFiles: boolean;
  running: boolean;
  /** True when the last batch was stopped part-way through. */
  stopped: boolean;
  allDone: boolean;
  /** True when no uploaded image is waiting to be compressed. */
  unavailable: boolean;
  /** Results are already downloadable, so this is no longer the page's one action. */
  secondary?: boolean;
  onRun: () => void;
  onStop: () => void;
  onReset: () => void;
}

/** Step 2 action: start the batch, stop it mid-run, or reset the results. */
export function CompressAction({
  count,
  hasFiles,
  running,
  stopped,
  allDone,
  unavailable,
  secondary = false,
  onRun,
  onStop,
  onReset,
}: CompressActionProps) {
  const { t } = useI18n();
  const disabled = running || count === 0 || unavailable;

  const hint = running
    ? t("compressingHint")
    : stopped
      ? t("stoppedHint")
      : allDone
        ? t("allDoneHint")
        : t("compressIdleHint");

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <button
        type="button"
        onClick={onRun}
        disabled={disabled}
        className={secondary ? quietControl(disabled) : primaryControl(disabled)}
      >
        {running ? (
          <svg viewBox="0 0 24 24" className="h-4 w-4 animate-spin" fill="none" aria-hidden>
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
              d="M12 4v12m0 0l-4-4m4 4l4-4M5 19h14"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {t("compressButton")}
        {count > 0 && (
          <span
            className={[
              "num rounded px-1.5 text-[12px] font-medium",
              disabled
                ? "bg-[var(--color-surface-2)] text-[var(--color-ink-2)]"
                : secondary
                  ? "bg-[var(--color-surface-2)] text-[var(--color-ink-2)]"
                  : "bg-[var(--color-on-accent)]/20 text-[var(--color-on-accent)]",
            ].join(" ")}
          >
            {count}
          </span>
        )}
      </button>

      {running && (
        <button type="button" onClick={onStop} className={quietControl()}>
          {t("cancelButton")}
        </button>
      )}

      {hasFiles && !running && (
        <p className="hidden max-w-[40ch] text-[12.5px] leading-snug text-[var(--color-muted)] sm:block">
          {hint}
        </p>
      )}

      {/* The action dock already offers "clear and start over" after a download,
          so on a phone this duplicate is dropped rather than costing a row. */}
      {allDone && !running && (
        <span className="hidden sm:inline-flex">
          <button type="button" onClick={onReset} className={textControl()}>
            {t("resetResults")}
          </button>
        </span>
      )}
    </div>
  );
}

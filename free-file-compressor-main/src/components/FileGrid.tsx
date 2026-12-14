import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useRef, useState } from "react";
import { useI18n } from "../i18n/LanguageContext";
import { fileKey } from "../utils/fileKey";
import { formatSize } from "../utils/formatSize";
import type { FileStatus } from "./CompressAction";
import { IconButton } from "./IconButton";

const MAX_FILES = 6;

interface FileGridProps {
  files: File[];
  objectUrls: Map<File, string>;
  status: Map<File, FileStatus>;
  compressed: Map<File, Blob | null>;
  /** Set while a batch runs, so a single-file retry cannot overlap it. */
  retryDisabled: boolean;
  onFiles: (files: File[]) => void;
  onRemove: (file: File) => void;
  onRetry: (file: File) => void;
}

/**
 * An empty grid is one target, not six: a single drop zone recruits the first
 * file, and only once there is something to compare do the slots appear.
 */
export function FileGrid({
  files,
  objectUrls,
  status,
  compressed,
  retryDisabled,
  onFiles,
  onRemove,
  onRetry,
}: FileGridProps) {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const pick = useCallback(
    (list: FileList | null) => {
      if (!list) return;
      const images = Array.from(list).filter((f) => f.type.startsWith("image/"));
      if (images.length > 0) onFiles(images);
    },
    [onFiles]
  );

  const full = files.length >= MAX_FILES;
  const ghosts = MAX_FILES - files.length;

  return (
    <div
      data-testid="upload-zone"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        pick(e.dataTransfer.files);
      }}
      className={[
        "rounded-xl transition-shadow",
        dragging
          ? "ring-2 ring-[var(--color-accent)] ring-offset-2 ring-offset-[var(--color-surface)]"
          : "",
      ].join(" ")}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          pick(e.target.files);
          if (inputRef.current) inputRef.current.value = "";
        }}
        className="hidden"
        aria-label={t("selectImagesAria")}
      />

      {files.length === 0 ? (
        <button
          type="button"
          data-testid="file-slot"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--color-control-border)] px-6 py-10 text-center transition-colors hover:border-[var(--color-ink-3)] hover:bg-[var(--color-surface-2)]/50"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6 text-[var(--color-muted)]"
            aria-hidden
            fill="none"
          >
            <path
              d="M12 16V4m0 0L8 8m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {/* The section heading already says "Add images"; this box only has
              to say what to do with it. */}
          <span className="max-w-[34ch] text-[13px] leading-snug text-[var(--color-ink-2)]">
            {t("dropHint")}
          </span>
          <span className="t-meta num">{t("maxFilesBadge")}</span>
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <AnimatePresence initial={false}>
            {files.map((file) => {
              const url = objectUrls.get(file);
              const fileStatus = status.get(file) ?? "idle";
              const compressedBlob = compressed.get(file) ?? null;

              return (
                <motion.div
                  key={fileKey(file)}
                  layout={!reduceMotion}
                  data-testid="file-card"
                  data-status={fileStatus}
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={reduceMotion ? { duration: 0 } : { duration: 0.2 }}
                  className="relative rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-t-xl bg-[var(--color-surface-2)]">
                    {url ? (
                      <img
                        src={url}
                        alt={file.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[var(--color-ghost)]">
                        <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden fill="none">
                          <path
                            d="M12 16V4m0 0L8 8m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"
                            stroke="currentColor"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    )}

                    <Overlay
                      fileStatus={fileStatus}
                      label={t("compressingLabel")}
                      doneLabel={t("statusDone")}
                    />
                  </div>

                  {/* Kept inside the picture so it cannot collide with the
                      neighbouring tile, at full thumb size. */}
                  <div className="absolute right-1 top-1">
                    <IconButton
                      label={t("removeFileAria", { name: file.name })}
                      onClick={() => onRemove(file)}
                      tone="quiet"
                      overlay
                      className="rounded-full shadow-sm"
                    >
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden>
                        <path
                          d="M18 6L6 18M6 6l12 12"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </IconButton>
                  </div>

                  <div className="px-2.5 py-2">
                    <p className="truncate text-[12.5px] font-medium text-[var(--color-ink)]">
                      {file.name}
                    </p>
                    <div className="mt-0.5 flex items-baseline justify-between gap-2">
                      <p className="num whitespace-nowrap text-[11px] text-[var(--color-muted)]">
                        {formatSize(file.size)}
                        {compressedBlob ? ` → ${formatSize(compressedBlob.size)}` : ""}
                      </p>
                      {fileStatus === "error" ? (
                        <button
                          type="button"
                          onClick={() => onRetry(file)}
                          disabled={retryDisabled}
                          aria-label={t("retryFileAria", { name: file.name })}
                          className="inline-flex min-h-[28px] shrink-0 items-center text-[11px] font-semibold text-[var(--color-warn)] underline decoration-[var(--color-warn)]/40 underline-offset-2 transition-opacity hover:decoration-[var(--color-warn)] disabled:opacity-50"
                        >
                          {t("retryFile")}
                        </button>
                      ) : (
                        <StatusPill
                          fileStatus={fileStatus}
                          savedPercent={
                            compressedBlob
                              ? Math.round((1 - compressedBlob.size / file.size) * 100)
                              : null
                          }
                        />
                      )}
                    </div>
                    <SizeBar before={file.size} after={compressedBlob?.size ?? null} />
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {Array.from({ length: ghosts }, (_, i) => (
            <button
              key={`slot-${i}`}
              type="button"
              data-testid="file-slot"
              onClick={() => inputRef.current?.click()}
              disabled={full}
              className="flex aspect-[4/3] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--color-control-border)] text-[var(--color-muted)] transition-colors hover:border-[var(--color-ink-3)] hover:text-[var(--color-ink-2)]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden fill="none">
                <path
                  d="M12 5v14M5 12h14"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              {i === 0 && <span className="text-[11.5px] font-medium">{t("addMore")}</span>}
            </button>
          ))}
        </div>
      )}

      {full && <p className="mt-2 text-[12px] text-[var(--color-muted)]">{t("limitReached")}</p>}
    </div>
  );
}

/** Original width as the track, compressed size as the fill. */
function SizeBar({ before, after }: { before: number; after: number | null }) {
  const ratio = after != null ? Math.min(1, Math.max(0.02, after / before)) : 1;

  return (
    <div
      className="mt-1.5 h-1 overflow-hidden rounded-full bg-[var(--color-surface-2)]"
      aria-hidden
    >
      <div
        className={[
          "h-full rounded-full transition-[width] duration-500",
          after != null ? "bg-[var(--color-accent)]" : "bg-[var(--color-border)]",
        ].join(" ")}
        style={{ width: `${ratio * 100}%` }}
      />
    </div>
  );
}

function Overlay({
  fileStatus,
  label,
  doneLabel,
}: {
  fileStatus: FileStatus;
  label: string;
  doneLabel: string;
}) {
  if (fileStatus === "idle") return null;

  if (fileStatus === "done") {
    return (
      <span className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded bg-[var(--color-success)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--color-on-status)]">
        <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" aria-hidden>
          <path
            d="M5 12.5l4.5 4.5L19 7"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {doneLabel}
      </span>
    );
  }

  if (fileStatus === "error") {
    return (
      <span className="absolute left-1.5 top-1.5 rounded bg-[var(--color-warn)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--color-on-status)]">
        !
      </span>
    );
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-[var(--color-surface)]/75">
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 animate-spin text-[var(--color-accent)]"
        fill="none"
        aria-hidden
      >
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
        <path
          d="M12 2a10 10 0 019.95 9"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span className="text-[12px] font-medium text-[var(--color-ink-2)]">{label}</span>
    </div>
  );
}

function StatusPill({
  fileStatus,
  savedPercent,
}: {
  fileStatus: FileStatus;
  savedPercent: number | null;
}) {
  const { t } = useI18n();

  if (fileStatus === "done" && savedPercent != null) {
    return (
      <span className="num shrink-0 text-[11px] font-semibold text-[var(--color-accent)]">
        −{savedPercent}%
      </span>
    );
  }

  return (
    <span className="shrink-0 text-[11px] font-medium text-[var(--color-muted)]">
      {fileStatus === "compressing" ? t("statusWorking") : t("statusWaiting")}
    </span>
  );
}

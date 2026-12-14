import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../i18n/LanguageContext";
import { quietControl } from "./primaryControl";

const ACCEPTED = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];

interface BrandKitUploadProps {
  file: File | null;
  onSelect: (file: File | null) => void;
  disabled?: boolean;
}

/** Single-image drop zone. Replacing the image resets everything downstream. */
export function BrandKitUpload({ file, onSelect, disabled }: BrandKitUploadProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const pick = useCallback(
    (list: FileList | null) => {
      const next = list && Array.from(list).find((candidate) => ACCEPTED.includes(candidate.type));
      if (next) onSelect(next);
    },
    [onSelect]
  );

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          pick(event.dataTransfer.files);
        }}
        data-testid="brandkit-upload"
        className={[
          "relative flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors",
          dragging
            ? "border-[var(--color-accent)] bg-[var(--color-accent)]/8"
            : "border-[var(--color-control-border)] hover:border-[var(--color-ink-3)]",
        ].join(" ")}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(",")}
          onChange={(event) => {
            pick(event.target.files);
            if (inputRef.current) inputRef.current.value = "";
          }}
          className="hidden"
          aria-label={t("bkUploadAria")}
        />

        {preview ? (
          <div className="flex flex-col items-center gap-3">
            <div className="checker flex h-28 w-28 items-center justify-center overflow-hidden rounded-lg border border-[var(--color-line)]">
              <img src={preview} alt={file?.name ?? ""} className="max-h-full max-w-full object-contain" />
            </div>
            <p className="max-w-[18rem] truncate text-[13px] font-medium text-[var(--color-ink-2)]">
              {file?.name}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={disabled}
                className={quietControl(disabled)}
              >
                {t("bkUploadReplace")}
              </button>
              <button
                type="button"
                onClick={() => onSelect(null)}
                disabled={disabled}
                className="inline-flex min-h-[44px] items-center rounded-lg px-2.5 text-[13px] font-medium text-[var(--color-muted)] transition-colors hover:text-[var(--color-warn)] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
              >
                {t("bkUploadRemove")}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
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
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              className={quietControl(disabled)}
            >
              {t("bkUploadCta")}
            </button>
            <p className="t-meta max-w-[34ch]">{t("bkUploadHint")}</p>
          </div>
        )}
      </div>

      <p className="t-meta text-center">{t("bkMinSizeHint")}</p>
    </div>
  );
}

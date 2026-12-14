import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/LanguageContext";
import type { TranslationKey } from "../i18n/translations";
import { baseName, downloadBlob } from "../utils/download";
import { fileKey } from "../utils/fileKey";
import { formatSize } from "../utils/formatSize";
import { parsePageRanges } from "../utils/pageRanges";
import {
  MAX_CONVERT_IMAGES,
  type PdfMargin,
  type PdfPageSize,
} from "../utils/convertImagesToPdf";
import { MAX_PDF_PAGES, type PdfImageFormat, type RenderedPage } from "../utils/convertPdfToImages";
import { ConvertNotes, type ConvertDirection } from "./ConvertNotes";
import { StepRail } from "./StepRail";
import { Section } from "./Section";
import { IconButton } from "./IconButton";
import { fieldControl, primaryControl, quietControl } from "./primaryControl";

interface PdfResult {
  blob: Blob;
  name: string;
  pages: number;
}

interface ImagesResult {
  items: Array<RenderedPage & { url: string }>;
  zip: Blob | null;
  zipName: string;
}

const RESOLUTIONS: Record<"standard" | "high", number> = { standard: 2, high: 3 };

export function ConvertApp() {
  const { t } = useI18n();

  const [direction, setDirection] = useState<ConvertDirection>("toPdf");

  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<Map<File, string>>(new Map());

  const [pdf, setPdf] = useState<File | null>(null);
  const [pdfPages, setPdfPages] = useState<number | null>(null);
  const [readingPdf, setReadingPdf] = useState(false);

  const [pageSize, setPageSize] = useState<PdfPageSize>("a4");
  const [margin, setMargin] = useState<PdfMargin>("small");
  const [format, setFormat] = useState<PdfImageFormat>("png");
  const [resolution, setResolution] = useState<"standard" | "high">("standard");
  const [pageRange, setPageRange] = useState("");
  const [zip, setZip] = useState(true);

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [pdfResult, setPdfResult] = useState<PdfResult | null>(null);
  const [imagesResult, setImagesResult] = useState<ImagesResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Result thumbnails are owned here so they can all be revoked in one place.
  const resultUrls = useRef<string[]>([]);
  const revokeResults = useCallback(() => {
    for (const url of resultUrls.current) URL.revokeObjectURL(url);
    resultUrls.current = [];
  }, []);
  useEffect(() => revokeResults, [revokeResults]);

  const clearResults = useCallback(() => {
    revokeResults();
    setPdfResult(null);
    setImagesResult(null);
    setError(null);
    setNotice(null);
  }, [revokeResults]);

  const addImages = (incoming: File[]) => {
    const room = MAX_CONVERT_IMAGES - images.length;
    const accepted = incoming.filter((file) => file.type.startsWith("image/")).slice(0, Math.max(0, room));
    if (accepted.length === 0) return;

    const urls = new Map(previews);
    for (const file of accepted) urls.set(file, URL.createObjectURL(file));
    setPreviews(urls);
    setImages([...images, ...accepted]);
    clearResults();
    setNotice(accepted.length < incoming.length ? t("cvTooManyImages", { max: MAX_CONVERT_IMAGES }) : null);
  };

  const removeImage = (file: File) => {
    const url = previews.get(file);
    if (url) URL.revokeObjectURL(url);
    setPreviews((prev) => {
      const next = new Map(prev);
      next.delete(file);
      return next;
    });
    setImages((prev) => prev.filter((candidate) => candidate !== file));
    clearResults();
  };

  const moveImage = (index: number, delta: number) => {
    setImages((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    clearResults();
  };

  const selectPdf = async (next: File | null) => {
    clearResults();
    setPdfPages(null);
    setPageRange("");
    setPdf(next);
    if (!next) return;

    setReadingPdf(true);
    try {
      const { readPdfInfo } = await import("../utils/convertPdfToImages");
      const info = await readPdfInfo(next);
      setPdfPages(info.pageCount);
    } catch (err) {
      setError(t(errorKey(err)));
    } finally {
      setReadingPdf(false);
    }
  };

  const switchDirection = (next: ConvertDirection) => {
    if (next === direction) return;
    setDirection(next);
    clearResults();
  };

  const convertToPdf = async () => {
    if (running || images.length === 0) return;
    clearResults();
    setRunning(true);
    setProgress({ done: 0, total: images.length });

    try {
      const { imagesToPdf } = await import("../utils/convertImagesToPdf");
      const result = await imagesToPdf(images, {
        pageSize,
        margin,
        onProgress: (done, total) => setProgress({ done, total }),
      });
      setPdfResult({
        blob: result.blob,
        name: `${baseName(images[0].name)}.pdf`,
        pages: result.pageCount,
      });
    } catch {
      setError(t("cvErrorImages"));
    } finally {
      setProgress(null);
      setRunning(false);
    }
  };

  const convertToImages = async () => {
    if (running || !pdf || !pdfPages) return;
    const parsed = parsePageRanges(pageRange, pdfPages);

    if (parsed.pages.length === 0) {
      setError(t("cvErrorNoPages"));
      return;
    }
    if (parsed.pages.length > MAX_PDF_PAGES) {
      setError(t("cvErrorTooManyPages", { count: parsed.pages.length, max: MAX_PDF_PAGES }));
      return;
    }

    clearResults();
    setRunning(true);
    setProgress({ done: 0, total: parsed.pages.length });

    try {
      const { pdfToImages, pagesToZip } = await import("../utils/convertPdfToImages");
      const rendered = await pdfToImages(pdf, {
        pages: parsed.pages,
        format,
        scale: RESOLUTIONS[resolution],
        onProgress: (done, total) => setProgress({ done, total }),
      });

      const items = rendered.map((page) => {
        const url = URL.createObjectURL(page.blob);
        resultUrls.current.push(url);
        return { ...page, url };
      });
      const zipName = `${baseName(pdf.name)}-pages.zip`;
      const zipBlob = zip ? await pagesToZip(items) : null;

      setImagesResult({ items, zip: zipBlob, zipName });
      if (parsed.invalid.length > 0) {
        setNotice(t("cvPageRangeIgnored", { tokens: parsed.invalid.join(", ") }));
      }
    } catch (err) {
      setError(t(errorKey(err)));
    } finally {
      setProgress(null);
      setRunning(false);
    }
  };

  const startOver = () => {
    for (const url of previews.values()) URL.revokeObjectURL(url);
    setPreviews(new Map());
    setImages([]);
    setPdf(null);
    setPdfPages(null);
    setPageRange("");
    clearResults();
  };

  const download = () => {
    if (pdfResult) {
      downloadBlob(pdfResult.blob, pdfResult.name);
      return;
    }
    if (!imagesResult) return;
    if (imagesResult.zip) {
      downloadBlob(imagesResult.zip, imagesResult.zipName);
      return;
    }
    // Staggered so the browser does not block a burst of downloads.
    imagesResult.items.forEach((item, index) => {
      setTimeout(() => downloadBlob(item.blob, item.name), index * 350);
    });
  };

  const hasInput = direction === "toPdf" ? images.length > 0 : pdf !== null;
  const hasResult = pdfResult !== null || imagesResult !== null;
  const current = hasResult ? 3 : hasInput ? 2 : 1;

  // The result lands below the fold on a phone: bring it into view once, without
  // yanking the page while the user is still adjusting options.
  const resultRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!hasResult) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    resultRef.current?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }, [hasResult]);

  const downloadLabel = pdfResult
    ? t("cvDownloadPdf")
    : imagesResult?.zip
      ? t("cvDownloadZip")
      : t("cvDownloadPages", { count: imagesResult?.items.length ?? 0 });

  const rangePreview =
    pdf && pdfPages ? parsePageRanges(pageRange, pdfPages) : { pages: [], invalid: [] };

  const canConvert = direction === "toPdf" ? images.length > 0 : pdf !== null && pdfPages !== null;
  const convertAction = direction === "toPdf" ? convertToPdf : convertToImages;

  return (
    <main id="main" aria-label={t("modeConvert")} className="mx-auto max-w-3xl px-4 pt-5 sm:px-6 sm:pt-7">
      <StepRail
        steps={[t("cvStep1Label"), t("cvStep2Label"), t("cvStep3Label")]}
        current={current}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div
          role="group"
          aria-label={t("cvDirAria")}
          className="flex w-full rounded-xl border border-[var(--color-border)] p-0.5 sm:w-auto"
        >
          {(["toPdf", "toImages"] as const).map((option) => {
            const active = direction === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => switchDirection(option)}
                className={[
                  "min-h-[44px] flex-1 rounded-[9px] px-3 py-1.5 text-[13px] font-medium transition-colors sm:min-h-8 sm:flex-none sm:px-3.5",
                  active
                    ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                    : "text-[var(--color-muted)] hover:text-[var(--color-ink)]",
                ].join(" ")}
              >
                {t(option === "toPdf" ? "cvDirToPdf" : "cvDirToImages")}
              </button>
            );
          })}
        </div>
        <p className="t-meta">{t("cvPrivacyNote")}</p>
      </div>

      <div className="grid gap-3.5">
        <Section title={t("cvStep1Title")} help={t("cvStep1Help")} testId="convert-step-1">
          {direction === "toPdf" ? (
            <ImagePicker
              images={images}
              previews={previews}
              disabled={running}
              onFiles={addImages}
              onRemove={removeImage}
              onMove={moveImage}
            />
          ) : (
            <PdfPicker
              file={pdf}
              pages={pdfPages}
              reading={readingPdf}
              disabled={running}
              onSelect={selectPdf}
            />
          )}

          {notice && (
            <p role="status" className="mt-3 text-[12.5px] leading-snug text-[var(--color-warn)]">
              {notice}
            </p>
          )}
        </Section>

        <Section title={t("cvStep2Title")} help={t("cvStep2Help")} testId="convert-step-2">
          <div className="grid gap-3.5 sm:grid-cols-2">
            {direction === "toPdf" ? (
              <>
                <Field label={t("cvPageSize")} help={t("cvPageSizeHelp")} htmlFor="cv-page-size">
                  <select
                    id="cv-page-size"
                    value={pageSize}
                    disabled={running}
                    onChange={(event) => {
                      setPageSize(event.target.value as PdfPageSize);
                      clearResults();
                    }}
                    className={fieldControl}
                  >
                    <option value="a4">{t("cvPageSizeA4")}</option>
                    <option value="letter">{t("cvPageSizeLetter")}</option>
                    <option value="fit">{t("cvPageSizeFit")}</option>
                  </select>
                </Field>

                <Field label={t("cvMargin")} help={t("cvMarginHelp")} htmlFor="cv-margin">
                  <select
                    id="cv-margin"
                    value={margin}
                    disabled={running || pageSize === "fit"}
                    onChange={(event) => {
                      setMargin(event.target.value as PdfMargin);
                      clearResults();
                    }}
                    className={fieldControl}
                  >
                    <option value="none">{t("cvMarginNone")}</option>
                    <option value="small">{t("cvMarginSmall")}</option>
                    <option value="medium">{t("cvMarginMedium")}</option>
                  </select>
                </Field>
              </>
            ) : (
              <>
                <Field label={t("cvImageFormat")} help={t("cvFormatHelp")} htmlFor="cv-format">
                  <select
                    id="cv-format"
                    value={format}
                    disabled={running}
                    onChange={(event) => {
                      setFormat(event.target.value as PdfImageFormat);
                      clearResults();
                    }}
                    className={fieldControl}
                  >
                    <option value="png">{t("cvFormatPng")}</option>
                    <option value="jpeg">{t("cvFormatJpeg")}</option>
                    <option value="webp">{t("cvFormatWebp")}</option>
                  </select>
                </Field>

                <Field label={t("cvResolution")} help={t("cvResolutionHelp")} htmlFor="cv-resolution">
                  <select
                    id="cv-resolution"
                    value={resolution}
                    disabled={running}
                    onChange={(event) => {
                      setResolution(event.target.value as "standard" | "high");
                      clearResults();
                    }}
                    className={fieldControl}
                  >
                    <option value="standard">{t("cvResolutionStandard")}</option>
                    <option value="high">{t("cvResolutionHigh")}</option>
                  </select>
                </Field>

                <Field
                  label={t("cvPageRange")}
                  help={t("cvPageRangeHelp")}
                  htmlFor="cv-page-range"
                >
                  <input
                    id="cv-page-range"
                    type="text"
                    inputMode="numeric"
                    value={pageRange}
                    disabled={running || !pdfPages}
                    placeholder={t("cvPageRangePlaceholder")}
                    onChange={(event) => {
                      setPageRange(event.target.value);
                      clearResults();
                    }}
                    className={`num ${fieldControl}`}
                  />
                </Field>

                <div className="flex items-center">
                  <label className="flex cursor-pointer items-start gap-2.5 py-2 text-[14px] text-[var(--color-ink-2)]">
                    <input
                      type="checkbox"
                      checked={zip}
                      disabled={running}
                      onChange={(event) => {
                        setZip(event.target.checked);
                        clearResults();
                      }}
                      className="mt-0.5 h-5 w-5 shrink-0"
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="font-medium text-[var(--color-ink)]">{t("cvZipToggle")}</span>
                      <span className="text-[12.5px] leading-snug text-[var(--color-muted)]">
                        {t("cvZipToggleHelp")}
                      </span>
                    </span>
                  </label>
                </div>
              </>
            )}
          </div>

          {pdf && pdfPages && rangePreview.invalid.length > 0 && (
            <p role="status" className="mt-2 text-[12.5px] leading-snug text-[var(--color-warn)]">
              {t("cvPageRangeIgnored", { tokens: rangePreview.invalid.join(", ") })}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={convertAction}
              disabled={!canConvert || running}
              className={primaryControl(!canConvert || running)}
            >
              {t(direction === "toPdf" ? "cvConvertImagesButton" : "cvConvertPdfButton")}
            </button>
            <p className="max-w-[38ch] text-[12.5px] leading-snug text-[var(--color-muted)]">
              {!canConvert
                ? t("cvConvertFirstHint")
                : progress
                  ? t(direction === "toPdf" ? "cvConvertRunningImages" : "cvConvertRunning", {
                      done: progress.done,
                      total: progress.total,
                    })
                  : t("cvConvertIdleHint")}
            </p>
          </div>

          {progress && (
            <div
              role="progressbar"
              aria-label={t("cvProgressLabel")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round((progress.done / progress.total) * 100)}
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--color-surface-2)]"
            >
              <div
                className="h-full rounded-full bg-[var(--color-accent)] transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
              />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-[var(--color-warn)]/40 bg-[var(--color-warn)]/8 px-3 py-2 text-[13px] leading-snug text-[var(--color-warn)]"
            >
              {error}
            </p>
          )}

          {/* The trade-offs are reference material, not a step: shut by default
              so they stop pushing the action below the fold on a phone. */}
          <ConvertNotes direction={direction} />
        </Section>

        {hasResult && (
          <Section
            sectionRef={resultRef}
            title={t("cvStep3Title")}
            help={t("cvStep3Help")}
            testId="convert-step-3"
            className="scroll-mt-24"
          >
            <div className="flex flex-col items-stretch gap-x-4 gap-y-2 sm:flex-row sm:flex-wrap sm:items-center">
              <button type="button" onClick={download} className={primaryControl(false)}>
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden fill="none">
                  <path
                    d="M12 3v12m0 0l-4-4m4 4l4-4M5 17v2a2 2 0 002 2h10a2 2 0 002-2v-2"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {downloadLabel}
              </button>
              <p className="num text-[12.5px] text-[var(--color-muted)]">
                {pdfResult
                  ? t("cvResultPdf", {
                      pages: pdfResult.pages,
                      size: formatSize(pdfResult.blob.size),
                    })
                  : imagesResult
                    ? t("cvResultImages", {
                        count: imagesResult.items.length,
                        size: formatSize(imagesResult.items.reduce((sum, page) => sum + page.blob.size, 0)),
                      })
                    : ""}
              </p>
              <button type="button" onClick={startOver} className="self-start text-[12.5px] font-medium text-[var(--color-muted)] underline decoration-[var(--color-border)] underline-offset-4 transition-colors hover:text-[var(--color-ink)] sm:min-h-0">
                {t("cvStartOver")}
              </button>
            </div>

            {imagesResult && (
              <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {imagesResult.items.map((page) => (
                  <li
                    key={page.name}
                    className="overflow-hidden rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)]"
                  >
                    <div className="checker flex aspect-[4/3] items-center justify-center overflow-hidden">
                      <img
                        src={page.url}
                        alt={page.name}
                        loading="lazy"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="px-2.5 py-2">
                      <p
                        className="truncate text-[12.5px] font-medium text-[var(--color-ink)]"
                        title={page.name}
                      >
                        {page.name}
                      </p>
                      <p className="num mt-0.5 whitespace-nowrap text-[11px] text-[var(--color-muted)]">
                        {page.width} × {page.height} · {formatSize(page.blob.size)}
                      </p>
                      <button
                        type="button"
                        onClick={() => downloadBlob(page.blob, page.name)}
                        className="mt-1.5 inline-flex min-h-[32px] items-center text-[12px] font-medium text-[var(--color-accent)] underline decoration-[var(--color-accent)]/40 underline-offset-2 hover:decoration-[var(--color-accent)]"
                      >
                        {t("cvDownloadPage", { page: page.pageNumber })}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}
      </div>
    </main>
  );
}

function Field({
  label,
  help,
  htmlFor,
  children,
}: {
  label: string;
  help: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="t-label">
        {label}
      </label>
      {children}
      <p className="text-[12px] leading-snug text-[var(--color-muted)]">{help}</p>
    </div>
  );
}

function ImagePicker({
  images,
  previews,
  disabled,
  onFiles,
  onRemove,
  onMove,
}: {
  images: File[];
  previews: Map<File, string>;
  disabled: boolean;
  onFiles: (files: File[]) => void;
  onRemove: (file: File) => void;
  onMove: (index: number, delta: number) => void;
}) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const full = images.length >= MAX_CONVERT_IMAGES;

  const pick = (list: FileList | null) => {
    if (!list) return;
    const next = Array.from(list).filter((file) => file.type.startsWith("image/"));
    if (next.length > 0) onFiles(next);
  };

  return (
    <div
      data-testid="convert-image-upload"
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
      className={[
        "rounded-xl transition-shadow",
        dragging ? "ring-2 ring-[var(--color-accent)] ring-offset-2 ring-offset-[var(--color-surface)]" : "",
      ].join(" ")}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        disabled={disabled || full}
        onChange={(event) => {
          pick(event.target.files);
          if (inputRef.current) inputRef.current.value = "";
        }}
        className="hidden"
        aria-label={t("cvAddImagesHint")}
      />

      {images.length === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--color-control-border)] px-6 py-10 text-center transition-colors hover:border-[var(--color-ink-3)] hover:bg-[var(--color-surface-2)]/50"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6 text-[var(--color-muted)]" aria-hidden fill="none">
            <path
              d="M12 16V4m0 0L8 8m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="t-subtitle">{t("cvAddImagesHint")}</span>
          <span className="t-meta max-w-[36ch]">{t("cvImagesEmpty", { max: MAX_CONVERT_IMAGES })}</span>
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {images.map((file, index) => (
            <figure
              key={fileKey(file)}
              className="relative rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)]"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-t-xl bg-[var(--color-surface-2)]">
                <img
                  src={previews.get(file)}
                  alt={file.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="num absolute left-1.5 top-1.5 rounded bg-[var(--color-ink)]/85 px-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--color-paper)]">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <figcaption className="px-2.5 py-2">
                <p className="truncate text-[12.5px] font-medium text-[var(--color-ink)]">{file.name}</p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
                  <span className="num text-[11px] text-[var(--color-muted)]">{formatSize(file.size)}</span>
                  <div className="flex items-center gap-1">
                    <IconButton
                      label={t("cvMoveEarlier", { name: file.name })}
                      disabled={disabled || index === 0}
                      bare
                      onClick={() => onMove(index, -1)}
                    >
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden>
                        <path
                          d="M15 5l-7 7 7 7"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </IconButton>
                    <IconButton
                      label={t("cvMoveLater", { name: file.name })}
                      disabled={disabled || index === images.length - 1}
                      bare
                      onClick={() => onMove(index, 1)}
                    >
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden>
                        <path
                          d="M9 5l7 7-7 7"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </IconButton>
                    <IconButton
                      label={t("cvRemoveImage", { name: file.name })}
                      disabled={disabled}
                      tone="quiet"
                      bare
                      onClick={() => onRemove(file)}
                    >
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden>
                        <path
                          d="M6 6l12 12M18 6L6 18"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                        />
                      </svg>
                    </IconButton>
                  </div>
                </div>
              </figcaption>
            </figure>
          ))}

          {!full && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              className="flex aspect-[4/3] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--color-control-border)] text-[var(--color-muted)] transition-colors hover:border-[var(--color-ink-3)] hover:text-[var(--color-ink-2)]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden fill="none">
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <span className="text-[11.5px] font-medium">
                {t("cvImagesCount", { count: images.length, max: MAX_CONVERT_IMAGES })}
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function PdfPicker({
  file,
  pages,
  reading,
  disabled,
  onSelect,
}: {
  file: File | null;
  pages: number | null;
  reading: boolean;
  disabled: boolean;
  onSelect: (file: File | null) => void;
}) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (list: FileList | null) => {
    if (!list) return;
    const next = Array.from(list).find(
      (candidate) => candidate.type === "application/pdf" || candidate.name.toLowerCase().endsWith(".pdf")
    );
    if (next) onSelect(next);
  };

  return (
    <div
      data-testid="convert-pdf-upload"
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
      className={[
        "rounded-xl transition-shadow",
        dragging ? "ring-2 ring-[var(--color-accent)] ring-offset-2 ring-offset-[var(--color-surface)]" : "",
      ].join(" ")}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        disabled={disabled}
        onChange={(event) => {
          pick(event.target.files);
          if (inputRef.current) inputRef.current.value = "";
        }}
        className="hidden"
        aria-label={t("cvAddPdfHint")}
      />

      {file ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] px-3.5 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-surface-2)] text-[var(--color-ink-2)]">
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden fill="none">
              <path
                d="M6 3h8l4 4v14H6z M14 3v4h4"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div className="min-w-0 flex-1 basis-40">
            <p className="truncate text-[14px] font-medium text-[var(--color-ink)]">{file.name}</p>
            <p className="num whitespace-nowrap text-[11.5px] text-[var(--color-muted)]">
              {formatSize(file.size)}
              {reading ? ` · ${t("cvPdfReading")}` : pages ? ` · ${t("cvPdfPages", { pages })}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              className={quietControl(disabled)}
            >
              {t("cvPdfReplace")}
            </button>
            <button
              type="button"
              onClick={() => onSelect(null)}
              disabled={disabled}
              className="inline-flex min-h-[44px] items-center rounded-lg px-2.5 text-[13px] font-medium text-[var(--color-muted)] transition-colors hover:text-[var(--color-warn)] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9"
            >
              {t("cvPdfRemove")}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--color-control-border)] px-6 py-10 text-center transition-colors hover:border-[var(--color-ink-3)] hover:bg-[var(--color-surface-2)]/50"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6 text-[var(--color-muted)]" aria-hidden fill="none">
            <path d="M6 3h8l4 4v14H6z M14 3v4h4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          <span className="t-subtitle">{t("cvAddPdfHint")}</span>
        </button>
      )}
    </div>
  );
}

function errorKey(error: unknown): TranslationKey {
  const name = (error as { name?: string } | null)?.name ?? "";
  if (name === "PasswordException") return "cvErrorPdfPassword";
  if (name === "InvalidPDFException") return "cvErrorPdfRead";
  return "cvErrorGeneric";
}

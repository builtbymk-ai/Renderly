import { useCallback, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useI18n } from "../i18n/LanguageContext";
import { compressToFloor } from "../utils/compress";
import { StepRail } from "./StepRail";
import { Section } from "./Section";
import { TargetInput } from "./TargetInput";
import { FileGrid } from "./FileGrid";
import { CompressAction, type FileStatus } from "./CompressAction";
import { SummaryStrip } from "./SummaryStrip";
import { summarizeCompression } from "../utils/summary";

export function CompressorApp() {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const [files, setFiles] = useState<File[]>([]);
  const [objectUrls, setObjectUrls] = useState<Map<File, string>>(new Map());
  const [targetKB, setTargetKB] = useState<number>(150);
  const [compressed, setCompressed] = useState<Map<File, Blob | null>>(new Map());
  const [status, setStatus] = useState<Map<File, FileStatus>>(new Map());
  const [limitError, setLimitError] = useState<{ count: number; slots: number } | null>(null);
  const [running, setRunning] = useState(false);
  const [stopped, setStopped] = useState(false);
  const cancelRef = useRef(false);
  const runningRef = useRef(false);

  const addFiles = (next: File[]) => {
    setLimitError(null);
    if (files.length + next.length > 6) {
      setLimitError({ count: next.length, slots: 6 - files.length });
      return;
    }
    const merged = [...files, ...next];
    const urls = new Map(objectUrls);
    for (const file of next) {
      urls.set(file, URL.createObjectURL(file));
    }
    setFiles(merged);
    setObjectUrls(urls);
    setCompressed(new Map());
    setStatus(new Map());
    setStopped(false);
  };

  const removeFile = (file: File) => {
    const existingUrl = objectUrls.get(file);
    if (existingUrl) URL.revokeObjectURL(existingUrl);
    setFiles((prev) => prev.filter((f) => f !== file));
    setObjectUrls((prev) => {
      const next = new Map(prev);
      next.delete(file);
      return next;
    });
    setCompressed((prev) => {
      const next = new Map(prev);
      next.delete(file);
      return next;
    });
    setStatus((prev) => {
      const next = new Map(prev);
      next.delete(file);
      return next;
    });
  };

  const fullReset = useCallback(() => {
    for (const url of objectUrls.values()) URL.revokeObjectURL(url);
    setFiles([]);
    setObjectUrls(new Map());
    setCompressed(new Map());
    setStatus(new Map());
    setLimitError(null);
    setStopped(false);
  }, [objectUrls]);

  const resetCompressed = useCallback(() => {
    setCompressed(new Map());
    setStatus(new Map());
    setStopped(false);
  }, []);

  /**
   * Compress the given images, strictly one at a time, so a heavy batch cannot
   * leave the rest stuck on a loading state. `stop` breaks after the image in
   * flight; results already produced are kept.
   */
  const compressFiles = useCallback(
    async (targets: File[]) => {
      if (runningRef.current || targets.length === 0) return;
      runningRef.current = true;
      cancelRef.current = false;
      setStopped(false);
      setRunning(true);

      const targetBytes = targetKB * 1024;

      setStatus((prev) => {
        const next = new Map(prev);
        for (const file of targets) next.set(file, "idle");
        return next;
      });
      setCompressed((prev) => {
        const next = new Map(prev);
        for (const file of targets) next.delete(file);
        return next;
      });

      for (let i = 0; i < targets.length; i++) {
        if (cancelRef.current) break;
        const file = targets[i];
        // Breathing room between images keeps the UI responsive; the last one
        // ends the batch immediately so it is not left still "running".
        if (i > 0) await sleep(20);

        setStatus((prev) => new Map(prev).set(file, "compressing"));
        // Yield to the browser so the state repaints before the canvas work.
        await nextFrame();

        try {
          const result = await compressToFloor(file, targetBytes);
          setCompressed((prev) => new Map(prev).set(file, result.blob));
          setStatus((prev) => new Map(prev).set(file, "done"));
        } catch {
          setCompressed((prev) => new Map(prev).set(file, null));
          setStatus((prev) => new Map(prev).set(file, "error"));
        }
      }

      if (cancelRef.current) {
        setStatus((prev) => {
          const next = new Map(prev);
          for (const [file, value] of next) if (value === "compressing") next.set(file, "idle");
          return next;
        });
        setStopped(true);
      }

      runningRef.current = false;
      setRunning(false);
    },
    [targetKB]
  );

  const stop = useCallback(() => {
    cancelRef.current = true;
  }, []);

  // Partial success is enough to download: failed images are skipped and called out.
  const summary = summarizeCompression(files, compressed);
  const failedFiles = files.filter((f) => status.get(f) === "error");
  // Everything not yet finished: untouched, stopped part-way, or failed. A run
  // always compresses exactly this set, so "Compress again" keeps finished
  // results instead of throwing them away.
  const queued = files.filter((f) => status.get(f) !== "done");
  const allDone = files.length > 0 && queued.length === 0;
  const current = files.length === 0 ? 1 : summary.ready ? 3 : 2;

  return (
    <main id="main" className="mx-auto max-w-3xl px-4 pt-5 sm:px-6 sm:pt-7">
      <StepRail
        steps={[t("step1Label"), t("step2Label"), t("step3Label")]}
        current={current}
      />

      {/* Announced to screen readers when the batch finishes. */}
      <p role="status" aria-live="polite" className="sr-only">
        {allDone ? t("batchComplete", { count: files.length }) : ""}
      </p>

      <Section title={t("step1Title")} help={t("step1Help")} testId="step-1">
        <FileGrid
          files={files}
          objectUrls={objectUrls}
          status={status}
          compressed={compressed}
          retryDisabled={running}
          onFiles={(next) => addFiles(next)}
          onRemove={removeFile}
          onRetry={(file) => compressFiles([file])}
        />

        {limitError && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.2 }}
            role="alert"
            className="mt-3 rounded-lg border border-[var(--color-warn)]/40 bg-[var(--color-warn)]/8 px-3 py-2 text-[12.5px] leading-snug text-[var(--color-warn)]"
          >
            {t("limitWarning", { count: limitError.count, slots: limitError.slots })}
          </motion.div>
        )}
      </Section>

      <section
        className="sticky bottom-0 z-30 -mx-4 mt-4 border-t border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-2.5 sm:-mx-6 sm:px-6 sm:py-3"
        aria-label={t("step2Label")}
        data-testid="step-2"
      >
        <div className="mx-auto max-w-3xl">
          <div
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
            role="group"
            aria-label={t("step3Label")}
            data-testid="step-3"
          >
            <SummaryStrip
              summary={summary}
              failed={failedFiles.length}
              busy={running}
              onRetryFailed={() => compressFiles(failedFiles)}
              onFullReset={fullReset}
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--color-line)] pt-2">
            <TargetInput value={targetKB} onChange={setTargetKB} />
            <CompressAction
              count={queued.length}
              hasFiles={files.length > 0}
              running={running}
              stopped={stopped}
              allDone={allDone}
              unavailable={queued.length === 0}
              secondary={summary.ready}
              onRun={() => compressFiles(queued)}
              onStop={stop}
              onReset={resetCompressed}
            />
          </div>
        </div>
      </section>
    </main>
  );
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

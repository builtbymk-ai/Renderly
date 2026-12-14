import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/LanguageContext";
import { FILE_SPECS } from "../utils/transform";
import { buildBrandKit, downloadBlob, type BuildProgress } from "../utils/zipBuilder";
import { AssetContactSheet, type AssetTile } from "./AssetContactSheet";
import { BrandKitUpload } from "./BrandKitUpload";
import { GenerateProgress } from "./GenerateProgress";
import { StepRail } from "./StepRail";
import { Section } from "./Section";
import { primaryControl } from "./primaryControl";

export function BrandKitApp() {
  const { t } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<BuildProgress | null>(null);
  const [assets, setAssets] = useState<AssetTile[] | null>(null);
  const [zip, setZip] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Object URLs live here so they can all be revoked on replace/unmount.
  const urls = useRef<string[]>([]);
  const generating = progress !== null && assets === null;

  const revokeAll = useCallback(() => {
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current = [];
  }, []);

  useEffect(() => revokeAll, [revokeAll]);

  const reset = useCallback(() => {
    revokeAll();
    setAssets(null);
    setZip(null);
    setProgress(null);
    setError(null);
  }, [revokeAll]);

  const selectFile = (next: File | null) => {
    reset();
    setFile(next);
  };

  const generate = async () => {
    if (!file || generating) return;
    reset();
    setProgress({ done: 0, total: FILE_SPECS.length + 2, name: "" });

    try {
      const result = await buildBrandKit(file, setProgress);
      setAssets(
        result.files.map((asset) => {
          const url = URL.createObjectURL(asset.blob);
          urls.current.push(url);
          return { ...asset, url };
        })
      );
      setZip(result.zip);
    } catch {
      setError(t("bkBuildError"));
    } finally {
      setProgress(null);
    }
  };

  const current = assets ? 3 : file ? 2 : 1;

  return (
    <main id="main" className="mx-auto max-w-3xl px-4 pt-5 sm:px-6 sm:pt-7">
      <StepRail
        steps={[t("bkStep1Label"), t("bkStep2Label"), t("bkStep3Label")]}
        current={current}
      />

      <div className="grid gap-3.5">
        <Section title={t("bkStep1Title")} help={t("bkStep1Help")} testId="brandkit-step-1">
          <BrandKitUpload file={file} onSelect={selectFile} disabled={generating} />
        </Section>

        <Section title={t("bkStep2Title")} help={t("bkStep2Help")} testId="brandkit-step-2">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button
                type="button"
                onClick={generate}
                disabled={!file || generating}
                className={primaryControl(!file || generating)}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden fill="none">
                  <path
                    d="M12 3v12m0 0l-4-4m4 4l4-4M5 17v2a2 2 0 002 2h10a2 2 0 002-2v-2"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {t("bkGenerateButton")}
              </button>
              <p className="max-w-[36ch] text-[12.5px] leading-snug text-[var(--color-muted)]">
                {!file ? t("bkUploadFirstHint") : t("bkGenerateHint")}
              </p>
            </div>

            {progress && <GenerateProgress progress={progress} />}

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-[var(--color-warn)]/40 bg-[var(--color-warn)]/8 px-3 py-2 text-[13px] leading-snug text-[var(--color-warn)]"
              >
                {error}
              </p>
            )}

            <p className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--color-success)]">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" aria-hidden>
                <path
                  d="M12 3l7 3v5c0 4.4-3 8.3-7 10-4-1.7-7-5.6-7-10V6z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
              {t("bkPrivacyNote")}
            </p>
          </div>
        </Section>

        {assets && zip && (
          <Section title={t("bkStep3Title")} help={t("bkStep3Help")} testId="brandkit-step-3">
            <button type="button" onClick={() => downloadBlob(zip)} className={primaryControl(false)}>
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden fill="none">
                <path
                  d="M12 3v12m0 0l-4-4m4 4l4-4M5 17v2a2 2 0 002 2h10a2 2 0 002-2v-2"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {t("bkDownloadButton")}
            </button>

            <AssetContactSheet assets={assets} />
          </Section>
        )}
      </div>
    </main>
  );
}

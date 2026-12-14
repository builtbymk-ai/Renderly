import { useI18n } from "../i18n/LanguageContext";
import type { TranslationKey } from "../i18n/translations";

export type ConvertDirection = "toPdf" | "toImages";

interface Notes {
  good: TranslationKey[];
  bad: TranslationKey[];
}

/** The honest trade-offs for each direction, kept next to the controls. */
const NOTES: Record<ConvertDirection, Notes> = {
  toPdf: {
    good: ["cvGoodFormats", "cvGoodOrder", "cvGoodResolution"],
    bad: ["cvBadReencode", "cvBadSize", "cvBadBars", "cvBadText"],
  },
  toImages: {
    good: ["cvGoodRange", "cvGoodNumbering", "cvGoodFormatChoice"],
    bad: ["cvBadRasterize", "cvBadPassword", "cvBadLoad", "cvBadMemory"],
  },
};

/**
 * The limits are the part people need before they start, but they are reference
 * material: a disclosure keeps them one tap away instead of pushing the primary
 * action below the fold on a phone.
 */
export function ConvertNotes({ direction }: { direction: ConvertDirection }) {
  const { t } = useI18n();
  const notes = NOTES[direction];

  return (
    <details className="group mt-4 border-t border-[var(--color-line)] pt-1">
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-[12.5px] font-medium text-[var(--color-ink-2)] transition-colors hover:text-[var(--color-ink)] [&::-webkit-details-marker]:hidden">
        <svg
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none"
          aria-hidden
          fill="none"
        >
          <path
            d="M9 5l7 7-7 7"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {t("cvNotesTitle")}
      </summary>

      <div className="pb-1 pt-2">
        <div className="grid gap-x-7 gap-y-4 sm:grid-cols-2">
          <NoteList title={t("cvNotesGood")} keys={notes.good} tone="good" />
          <NoteList title={t("cvNotesBad")} keys={notes.bad} tone="bad" />
        </div>

        <ul className="mt-4 flex flex-col gap-1.5 border-t border-[var(--color-line)] pt-3 text-[12.5px] leading-snug text-[var(--color-muted)]">
          <li>{t("cvNoteLocal")}</li>
          <li>{t("cvNoteTab")}</li>
          <li>{t("cvNoteBrowser")}</li>
        </ul>
      </div>
    </details>
  );
}

function NoteList({
  title,
  keys,
  tone,
}: {
  title: string;
  keys: TranslationKey[];
  tone: "good" | "bad";
}) {
  const { t } = useI18n();
  const accent = tone === "good" ? "text-[var(--color-success)]" : "text-[var(--color-warn)]";

  return (
    <div>
      <p className="t-label text-[var(--color-muted)]">{title}</p>
      <ul className="mt-2 flex flex-col gap-2">
        {keys.map((key) => (
          <li key={key} className="flex gap-2 text-[13px] leading-snug text-[var(--color-ink-2)]">
            <span aria-hidden className={`mt-0.5 shrink-0 ${accent}`}>
              {tone === "good" ? <CheckIcon /> : <AlertIcon />}
            </span>
            <span>{t(key)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden>
      <path
        d="M5 12.5l4.5 4.5L19 7"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden>
      <path d="M12 8v5m0 3.4v.1" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

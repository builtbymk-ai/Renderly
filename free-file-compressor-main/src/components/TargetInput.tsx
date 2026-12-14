import { useCallback } from "react";
import { useI18n } from "../i18n/LanguageContext";

interface TargetInputProps {
  value: number;
  onChange: (value: number) => void;
}

const PRESETS = [200, 400];
const MIN_KB = 1;

/** Compact size control: it lives inside the action bar, not in a card. */
export function TargetInput({ value, onChange }: TargetInputProps) {
  const { t } = useI18n();

  const clamp = useCallback((next: number) => {
    const num = Number(next);
    if (Number.isNaN(num)) return MIN_KB;
    return Math.max(MIN_KB, Math.round(num));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === "") {
      onChange(MIN_KB);
      return;
    }
    onChange(clamp(Number(raw)));
  };

  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
      <span className="t-label hidden sm:inline">{t("minSizeTitle")}</span>

      {/* Presets are a shortcut, not the only way in: on a phone they would cost
          a whole row of the action dock, so the number field carries it alone. */}
      <div
        role="group"
        aria-label={t("minSizeTitle")}
        className="hidden overflow-hidden rounded-lg border border-[var(--color-control-border)] sm:flex"
      >
        {PRESETS.map((preset) => {
          const active = value === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onChange(preset)}
              aria-pressed={active}
              className={[
                "num min-h-[44px] border-r border-[var(--color-control-border)] px-3 text-[13px] transition-colors last:border-r-0 sm:min-h-9 sm:px-2.5",
                active
                  ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                  : "text-[var(--color-ink-2)] hover:bg-[var(--color-surface-2)]",
              ].join(" ")}
            >
              {preset}KB
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1">
        <input
          type="number"
          min={MIN_KB}
          step={1}
          value={value}
          onChange={handleChange}
          aria-label={t("targetInputAria")}
          className="field num w-[4.5rem] text-right font-medium sm:min-h-9"
        />
        <span className="text-[12px] text-[var(--color-muted)]">KB</span>
      </div>
    </div>
  );
}

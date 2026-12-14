/**
 * The one primary action style, shared by every mode.
 *
 * The height is literal 44px: `min-h-11` resolves against a 15px root and comes
 * out at 41.25px, which is short of a thumb target.
 *
 * Disabled keeps the accent instead of dropping to a gray slab: the page's
 * heaviest control should never read as a dead element.
 */
export function primaryControl(disabled: boolean): string {
  return [
    "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold tracking-[-0.01em] transition-colors",
    disabled
      ? "cursor-not-allowed border-[var(--color-border)] bg-transparent text-[var(--color-muted)]"
      : "border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-on-accent)] hover:border-[var(--color-accent-2)] hover:bg-[var(--color-accent-2)] active:border-[var(--color-accent-2)] active:bg-[var(--color-accent-2)]",
  ].join(" ");
}

/** A bordered secondary action: same height as the primary, no accent. */
export function quietControl(disabled = false): string {
  return [
    "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-[13px] font-medium transition-colors sm:min-h-9",
    disabled
      ? "cursor-not-allowed border-[var(--color-line)] text-[var(--color-muted)] opacity-60"
      : "border-[var(--color-border)] text-[var(--color-ink-2)] hover:border-[var(--color-ink-3)] hover:text-[var(--color-ink)]",
  ].join(" ");
}

/** A text-only action for the low-priority end of a row. */
export function textControl(): string {
  return "inline-flex min-h-[44px] items-center text-[12.5px] font-medium text-[var(--color-muted)] underline decoration-[var(--color-border)] underline-offset-4 transition-colors hover:text-[var(--color-ink)] hover:decoration-[var(--color-ink-3)] sm:min-h-0";
}

/** Shared text and select field shell (see `.field` in index.css). */
export const fieldControl = "field w-full text-[var(--color-ink)]";

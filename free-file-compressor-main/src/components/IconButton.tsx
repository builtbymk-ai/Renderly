import type { ReactNode } from "react";

interface IconButtonProps {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  /** Use "quiet" for destructive actions that should not look primary. */
  tone?: "default" | "quiet";
  /** Floating over an image: the button needs its own ground. */
  overlay?: boolean;
  /** Borderless until hovered: for a cluster of small tile actions. */
  bare?: boolean;
  className?: string;
}

/**
 * One icon button for the whole app. It is 44px on phones so a thumb can hit it
 * and shrinks on desktop where a pointer does the aiming.
 */
export function IconButton({
  label,
  disabled,
  onClick,
  children,
  tone = "default",
  overlay = false,
  bare = false,
  className,
}: IconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={[
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-40",
        "sm:h-7 sm:w-7 sm:rounded-md",
        overlay
          ? "border-transparent bg-[var(--color-paper)]/88 backdrop-blur-sm"
          : bare
            ? "border-transparent bg-transparent hover:bg-[var(--color-surface-2)]"
            : "border-[var(--color-line)] bg-[var(--color-surface)]",
        tone === "quiet" ? "text-[var(--color-muted)]" : "text-[var(--color-ink-2)]",
        disabled
          ? ""
          : tone === "quiet"
            ? "hover:border-[var(--color-warn)] hover:text-[var(--color-warn)]"
            : "hover:border-[var(--color-ink-3)] hover:text-[var(--color-ink)]",
        className ?? "",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

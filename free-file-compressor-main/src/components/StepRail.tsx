interface StepRailProps {
  /** Labels only — the dot carries the state. */
  steps: string[];
  /** 1-based index of the step the user is on. */
  current: number;
}

/** One progress rail for the whole flow: done, current, ahead. */
export function StepRail({ steps, current }: StepRailProps) {
  return (
    <ol className="mb-5 flex items-center gap-2.5 text-[12px] font-medium">
      {steps.map((label, i) => {
        const index = i + 1;
        const done = index < current;
        const active = index === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={[
                "shrink-0 rounded-full",
                active
                  ? "h-2 w-2 bg-[var(--color-accent)] ring-[3px] ring-[var(--color-accent)]/18"
                  : done
                    ? "h-1.5 w-1.5 bg-[var(--color-accent)]/45"
                    : "h-1.5 w-1.5 border border-[var(--color-control-border)]",
              ].join(" ")}
              aria-hidden
            />
            <span
              className={[
                "truncate",
                active
                  ? "text-[var(--color-ink)]"
                  : done
                    ? "text-[var(--color-ink-3)]"
                    : "text-[var(--color-muted)]",
              ].join(" ")}
              aria-current={active ? "step" : undefined}
            >
              {label}
            </span>
            {index < steps.length && (
              <span
                className={[
                  "ml-0.5 h-px flex-1",
                  done ? "bg-[var(--color-accent)]/30" : "bg-[var(--color-line)]",
                ].join(" ")}
                aria-hidden
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

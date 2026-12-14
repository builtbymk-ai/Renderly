import type { ReactNode } from "react";

interface SectionProps {
  title: string;
  /** One line of context. Sits directly under the title, never above it. */
  help?: string;
  children: ReactNode;
  testId?: string;
  className?: string;
  /** Element ref, used for scrolling a finished result into view. */
  sectionRef?: React.Ref<HTMLElement>;
}

/**
 * One step of a flow. Every mode uses this so the panels, heading sizes and
 * padding cannot drift apart between compress, brand kit and convert.
 */
export function Section({ title, help, children, testId, className, sectionRef }: SectionProps) {
  return (
    <section
      ref={sectionRef}
      data-testid={testId}
      aria-label={title}
      className={["panel-flat rounded-2xl border p-4 sm:p-5", className ?? ""].join(" ")}
    >
      <h2 className="t-title">{title}</h2>
      {help ? <p className="t-meta mt-1">{help}</p> : null}
      <div className={help ? "mt-4" : "mt-3"}>{children}</div>
    </section>
  );
}

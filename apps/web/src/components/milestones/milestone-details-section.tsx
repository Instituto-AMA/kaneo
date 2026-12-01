import type { ReactNode } from "react";

type MilestoneDetailsSectionProps = {
  title: string;
  /** Shown at the right of the title, such as a count. */
  aside?: ReactNode;
  children: ReactNode;
};

/** A titled block of the milestone details panel. */
export function MilestoneDetailsSection({
  title,
  aside,
  children,
}: MilestoneDetailsSectionProps) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-medium text-muted-foreground text-xs">{title}</h3>
        {aside ? (
          <span className="text-muted-foreground text-xs tabular-nums">
            {aside}
          </span>
        ) : null}
      </div>
      {children}
    </section>
  );
}

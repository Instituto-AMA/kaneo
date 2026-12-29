import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { MarkdownRenderer } from "@/components/public-project/markdown-renderer";
import { cn } from "@/lib/cn";

type CollapsibleDescriptionProps = {
  content: string;
  /** Classes for the rendered markdown, such as its text size and color. */
  proseClassName?: string;
  className?: string;
  /** Extra controls shown beside the expand toggle, such as an edit action. */
  actions?: React.ReactNode;
};

// About four lines of body text; anything taller is cut and can be expanded.
const COLLAPSED_HEIGHT_PX = 92;

/** Rendered markdown that folds to a few lines with a "show more" toggle. */
export function CollapsibleDescription({
  content,
  proseClassName,
  className,
  actions,
}: CollapsibleDescriptionProps) {
  const { t } = useTranslation();
  const regionId = useId();
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  // The editor mounts its content after the first paint and reflows with the
  // container width, so the height is watched instead of read once.
  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const measure = () =>
      setOverflows(inner.offsetHeight > COLLAPSED_HEIGHT_PX + 8);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  const clipped = overflows && !expanded;

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div
        id={regionId}
        className={cn(
          "overflow-hidden",
          clipped &&
            "[mask-image:linear-gradient(to_bottom,black_calc(100%-1.5rem),transparent)]",
        )}
        style={clipped ? { maxHeight: COLLAPSED_HEIGHT_PX } : undefined}
      >
        <div ref={innerRef}>
          <MarkdownRenderer content={content} className={proseClassName} />
        </div>
      </div>
      {overflows || actions ? (
        <div className="flex items-center gap-3 text-[12px]">
          {overflows ? (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={regionId}
              onClick={() => setExpanded((current) => !current)}
              className="rounded-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              {expanded
                ? t("common:actions.showLess")
                : t("common:actions.showMore")}
            </button>
          ) : null}
          {actions}
        </div>
      ) : null}
    </div>
  );
}

import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/cn";
import type { TimelineArrow } from "./timeline-arrows";

export type ArrowControl = TimelineArrow & {
  title: string;
  removable: boolean;
  /** Takes the pointer: shows its title and highlights on hover. */
  hoverable: boolean;
};

type DependencyArrowsProps = {
  arrows: ArrowControl[];
  width: number;
  height: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  onRemove: (arrow: TimelineArrow) => void;
  /** The arrow drawn while connecting two bars. */
  draft: { d: string; valid: boolean } | null;
};

/**
 * The layer over the bars that makes "blocks" arrows usable: a wide,
 * invisible stroke along each one shows its title, highlights it, and
 * selects a removable arrow, which then offers a remove button at its
 * middle. The visible lines are drawn under the bars by
 * `DependencyArrowPaths`.
 */
export function DependencyArrows({
  arrows,
  width,
  height,
  selectedId,
  onSelect,
  onHover,
  onRemove,
  draft,
}: DependencyArrowsProps) {
  const { t } = useTranslation();
  const selected = arrows.find((arrow) => arrow.id === selectedId) ?? null;

  return (
    <>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-10 overflow-visible"
        width={width}
        height={height}
      >
        {arrows
          .filter((arrow) => arrow.hoverable)
          .map((arrow) => (
            <path
              key={arrow.id}
              d={arrow.d}
              fill="none"
              stroke="transparent"
              strokeWidth={12}
              className={cn(arrow.removable && "cursor-pointer")}
              style={{ pointerEvents: "stroke" }}
              data-no-pan=""
              data-arrow-control=""
              onPointerEnter={() => onHover(arrow.id)}
              onPointerLeave={() => onHover(null)}
              onClick={(event) => {
                event.stopPropagation();
                if (arrow.removable) {
                  onSelect(arrow.id === selectedId ? null : arrow.id);
                }
              }}
            >
              <title>{arrow.title}</title>
            </path>
          ))}
        {draft ? (
          <path
            d={draft.d}
            fill="none"
            strokeWidth={draft.valid ? 2 : 1.5}
            strokeLinecap="round"
            strokeDasharray={draft.valid ? undefined : "4 4"}
            className={
              draft.valid ? "stroke-primary" : "stroke-muted-foreground/70"
            }
          />
        ) : null}
      </svg>
      {selected?.removable ? (
        <button
          type="button"
          data-no-pan=""
          data-arrow-control=""
          onClick={() => onRemove(selected)}
          className="pointer-events-auto absolute z-30 flex h-6 -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full border bg-popover px-2 text-popover-foreground text-xs shadow-md outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          style={{ left: selected.mid.x, top: selected.mid.y }}
        >
          <X aria-hidden="true" className="size-3" />
          {t("tasks:milestones.removeDependency")}
        </button>
      ) : null}
    </>
  );
}

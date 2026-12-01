import { X } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/cn";
import type { Point } from "./dependency-path";
import type { TimelineArrow } from "./timeline-arrows";

type DependencyArrowsProps = {
  arrows: (TimelineArrow & { title: string; removable: boolean })[];
  width: number;
  height: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onRemove: (arrow: TimelineArrow) => void;
  /** The line drawn while connecting two bars, from the source to the cursor. */
  draft: { from: Point; to: Point; valid: boolean } | null;
};

/**
 * "Blocks" arrows over the timeline track. They sit above the bars but only
 * their stroke takes the pointer, so the bars under them stay usable. A
 * removable arrow selects on click and offers a remove button at its middle.
 */
export function DependencyArrows({
  arrows,
  width,
  height,
  selectedId,
  onSelect,
  onRemove,
  draft,
}: DependencyArrowsProps) {
  const { t } = useTranslation();
  const id = useId().replace(/:/g, "");
  const marker = (kind: "plain" | "conflict" | "active") =>
    `url(#${id}-${kind})`;
  const selected = arrows.find((arrow) => arrow.id === selectedId) ?? null;

  return (
    <>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-10 overflow-visible"
        width={width}
        height={height}
      >
        <defs>
          {(
            [
              ["plain", "fill-muted-foreground/70"],
              ["conflict", "fill-red-500"],
              ["active", "fill-foreground"],
            ] as const
          ).map(([kind, fill]) => (
            <marker
              key={kind}
              id={`${id}-${kind}`}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 8 4 L 0 8 z" className={fill} />
            </marker>
          ))}
        </defs>
        {arrows.map((arrow) => {
          const active = arrow.id === selectedId;
          return (
            <g key={arrow.id} className="group/arrow">
              {/* A wide invisible stroke makes a thin arrow easy to hit. */}
              {arrow.removable ? (
                <path
                  d={arrow.d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={12}
                  className="cursor-pointer"
                  style={{ pointerEvents: "stroke" }}
                  data-no-pan=""
                  data-arrow-control=""
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(active ? null : arrow.id);
                  }}
                >
                  <title>{arrow.title}</title>
                </path>
              ) : (
                <title>{arrow.title}</title>
              )}
              <path
                d={arrow.d}
                fill="none"
                strokeWidth={active ? 2 : 1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={arrow.conflict ? "4 3" : undefined}
                markerEnd={marker(
                  active ? "active" : arrow.conflict ? "conflict" : "plain",
                )}
                className={cn(
                  "transition-[stroke] duration-150 ease-out",
                  active
                    ? "stroke-foreground"
                    : arrow.conflict
                      ? "stroke-red-500"
                      : "stroke-muted-foreground/60 group-hover/arrow:stroke-foreground/80",
                )}
              />
            </g>
          );
        })}
        {draft ? (
          <path
            d={`M ${draft.from.x} ${draft.from.y} L ${draft.to.x} ${draft.to.y}`}
            fill="none"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            markerEnd={marker(draft.valid ? "active" : "plain")}
            className={
              draft.valid ? "stroke-foreground" : "stroke-muted-foreground"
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

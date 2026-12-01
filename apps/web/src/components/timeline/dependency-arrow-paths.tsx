import { useId } from "react";
import { cn } from "@/lib/cn";
import type { TimelineArrow } from "./timeline-arrows";

type ArrowTone = "plain" | "hover" | "active" | "conflict" | "conflictActive";

const TONES: Record<ArrowTone, { stroke: string; fill: string }> = {
  plain: {
    stroke: "stroke-muted-foreground/45",
    fill: "fill-muted-foreground/45",
  },
  hover: { stroke: "stroke-foreground/75", fill: "fill-foreground/75" },
  active: { stroke: "stroke-foreground", fill: "fill-foreground" },
  conflict: { stroke: "stroke-red-500/80", fill: "fill-red-500/80" },
  conflictActive: { stroke: "stroke-red-500", fill: "fill-red-500" },
};

type DependencyArrowPathsProps = {
  arrows: TimelineArrow[];
  width: number;
  height: number;
  selectedId: string | null;
  hoveredId: string | null;
};

/**
 * The drawn "blocks" arrows. This layer sits under the bars, so an arrow
 * that has to pass a bar goes behind it rather than across its name; the
 * clickable strokes live in a separate layer on top.
 */
export function DependencyArrowPaths({
  arrows,
  width,
  height,
  selectedId,
  hoveredId,
}: DependencyArrowPathsProps) {
  const id = useId().replace(/:/g, "");
  const tone = (arrow: TimelineArrow): ArrowTone => {
    const active = arrow.id === selectedId || arrow.id === hoveredId;
    if (arrow.conflict) return active ? "conflictActive" : "conflict";
    if (arrow.id === selectedId) return "active";
    return active ? "hover" : "plain";
  };

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 overflow-visible"
      width={width}
      height={height}
    >
      <defs>
        {(Object.keys(TONES) as ArrowTone[]).map((key) => (
          <marker
            key={key}
            id={`${id}-head-${key}`}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="8"
            markerHeight="8"
            markerUnits="userSpaceOnUse"
            orient="auto-start-reverse"
          >
            <path
              d="M 1 1.5 L 9 5 L 1 8.5 Q 2.2 5 1 1.5 z"
              className={TONES[key].fill}
            />
          </marker>
        ))}
      </defs>
      {arrows.map((arrow) => {
        const key = tone(arrow);
        const emphasized = arrow.id === selectedId || arrow.id === hoveredId;
        return (
          <path
            key={arrow.id}
            d={arrow.d}
            fill="none"
            strokeWidth={emphasized ? 2 : 1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={arrow.conflict ? "5 4" : undefined}
            markerEnd={`url(#${id}-head-${key})`}
            className={cn(
              "transition-[stroke,stroke-width] duration-150 ease-out",
              TONES[key].stroke,
            )}
          />
        );
      })}
    </svg>
  );
}

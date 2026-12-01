import { useMemo } from "react";
import type { TimelineRange, TimelineZoom } from "./timeline-scale";
import { buildTicks } from "./timeline-ticks";

type TimelineHeaderProps = {
  range: TimelineRange;
  zoom: TimelineZoom;
  width: number;
};

export function TimelineHeader({ range, zoom, width }: TimelineHeaderProps) {
  const { major, minor } = useMemo(
    () => buildTicks(range, zoom),
    [range, zoom],
  );

  return (
    <div
      className="sticky top-0 z-10 border-b border-border/80 bg-background/95 backdrop-blur"
      style={{ width }}
    >
      <div className="relative h-6">
        {major.map((tick) => (
          <span
            key={tick.date.toISOString()}
            className="absolute top-0 flex h-6 items-center pl-1 text-xs font-medium uppercase text-muted-foreground whitespace-nowrap"
            style={{ left: tick.x }}
          >
            {tick.label}
          </span>
        ))}
      </div>
      <div className="relative h-6">
        {minor.map((tick) => (
          <span
            key={tick.date.toISOString()}
            className="absolute top-0 flex h-6 items-center pl-1 text-[11px] text-muted-foreground/70 whitespace-nowrap"
            style={{ left: tick.x }}
          >
            {tick.label}
          </span>
        ))}
      </div>
    </div>
  );
}

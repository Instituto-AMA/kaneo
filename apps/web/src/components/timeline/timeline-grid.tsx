import { useMemo } from "react";
import type { TimelineRange, TimelineZoom } from "./timeline-scale";
import { buildTicks } from "./timeline-ticks";

type TimelineGridProps = {
  range: TimelineRange;
  zoom: TimelineZoom;
};

export function TimelineGrid({ range, zoom }: TimelineGridProps) {
  const { major } = useMemo(() => buildTicks(range, zoom), [range, zoom]);

  return (
    <div className="pointer-events-none absolute inset-0">
      {major.map((tick) => (
        <div
          key={tick.date.toISOString()}
          className="absolute top-0 bottom-0 w-px bg-border/50"
          style={{ left: tick.x }}
        />
      ))}
    </div>
  );
}

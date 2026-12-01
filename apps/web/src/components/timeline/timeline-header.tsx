import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  dateToX,
  PIXELS_PER_DAY,
  type TimelineRange,
  type TimelineZoom,
} from "./timeline-scale";
import { buildTicks } from "./timeline-ticks";

type TimelineHeaderProps = {
  range: TimelineRange;
  zoom: TimelineZoom;
  width: number;
};

export function TimelineHeader({ range, zoom, width }: TimelineHeaderProps) {
  const { t, i18n } = useTranslation();
  const today = new Date();
  const todayX =
    today >= range.start && today <= range.end
      ? dateToX(today, range, zoom) + PIXELS_PER_DAY[zoom] / 2
      : null;
  const { major, minor } = useMemo(
    () => buildTicks(range, zoom, i18n.language),
    [range, zoom, i18n.language],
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
        {todayX !== null ? (
          <span
            className="absolute top-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-1.5 text-[10px] leading-4 text-primary-foreground"
            style={{ left: todayX }}
          >
            {t("tasks:milestones.today")}
          </span>
        ) : null}
      </div>
    </div>
  );
}

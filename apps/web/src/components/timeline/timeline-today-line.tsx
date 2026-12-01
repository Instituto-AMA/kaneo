import { useTranslation } from "react-i18next";
import {
  dateToX,
  PIXELS_PER_DAY,
  type TimelineRange,
  type TimelineZoom,
} from "./timeline-scale";

type TimelineTodayLineProps = {
  range: TimelineRange;
  zoom: TimelineZoom;
  height?: number;
};

export function TimelineTodayLine({
  range,
  zoom,
  height,
}: TimelineTodayLineProps) {
  const { t } = useTranslation();
  const today = new Date();

  if (today < range.start || today > range.end) {
    return null;
  }

  const left = dateToX(today, range, zoom) + PIXELS_PER_DAY[zoom] / 2;

  return (
    <div
      className="pointer-events-none absolute top-0 bottom-0 w-px bg-primary/70"
      style={{
        left,
        ...(height !== undefined ? { height } : {}),
      }}
    >
      <span className="absolute top-0 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-1.5 text-[10px] leading-4 text-primary-foreground">
        {t("tasks:milestones.today")}
      </span>
    </div>
  );
}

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

/** The vertical line through today; the header carries its label. */
export function TimelineTodayLine({
  range,
  zoom,
  height,
}: TimelineTodayLineProps) {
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
    />
  );
}

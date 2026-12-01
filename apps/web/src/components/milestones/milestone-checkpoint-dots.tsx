import { useTranslation } from "react-i18next";
import { barGeometry } from "@/components/timeline/bar-geometry";
import { parseDate } from "@/components/timeline/parse-date";
import {
  dateToX,
  PIXELS_PER_DAY,
  type TimelineRange,
  type TimelineZoom,
} from "@/components/timeline/timeline-scale";
import { formatDateMedium } from "@/lib/format";
import type { MilestoneWithProgress } from "@/types/milestone";
import { checkpointLabelWidths } from "./checkpoint-label-widths";

type MilestoneCheckpointDotsProps = {
  milestone: MilestoneWithProgress;
  range: TimelineRange;
  zoom: TimelineZoom;
};

/** Vertical centre of the milestone bar (top-3 + half of h-6). */
const BAR_CENTER_Y = 24;

/**
 * The milestone's checkpoints as dots on its bar. One that falls outside the
 * milestone's dates sits past the bar, joined to it by a dashed line.
 */
export function MilestoneCheckpointDots({
  milestone,
  range,
  zoom,
}: MilestoneCheckpointDotsProps) {
  const { t } = useTranslation();
  const geometry = barGeometry(
    parseDate(milestone.startDate),
    parseDate(milestone.targetDate),
    range,
    zoom,
  );
  const dots = milestone.checkpoints.flatMap((checkpoint) => {
    const date = parseDate(checkpoint.date);
    if (!date) return [];
    return [
      {
        checkpoint,
        date,
        x: dateToX(date, range, zoom) + PIXELS_PER_DAY[zoom] / 2,
      },
    ];
  });
  if (dots.length === 0) return null;

  const widths = checkpointLabelWidths(dots.map(({ x }) => x));
  const barStart = geometry ? geometry.x : null;
  const barEnd = geometry
    ? geometry.kind === "bar"
      ? geometry.x + geometry.width
      : geometry.x
    : null;

  return (
    <>
      {dots.map(({ checkpoint, date, x }, index) => {
        const label = t("tasks:milestones.checkpointTitle", {
          name: checkpoint.name,
          date: formatDateMedium(date),
        });
        const outsideFrom =
          barStart !== null && x < barStart
            ? { left: x, width: barStart - x }
            : barEnd !== null && x > barEnd
              ? { left: barEnd, width: x - barEnd }
              : null;
        const width = widths[index] ?? null;
        return (
          <div key={checkpoint.id}>
            {outsideFrom ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute border-muted-foreground/60 border-t border-dashed"
                style={{
                  left: outsideFrom.left,
                  width: outsideFrom.width,
                  top: BAR_CENTER_Y,
                }}
              />
            ) : null}
            <span
              role="img"
              aria-label={label}
              title={label}
              data-no-pan=""
              className="absolute z-30 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground shadow-sm"
              style={{ left: x, top: BAR_CENTER_Y }}
            />
            {width !== null ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[37px] -translate-x-1 truncate whitespace-nowrap text-[10px] leading-3 text-muted-foreground"
                style={{ left: x, maxWidth: width }}
              >
                {checkpoint.name}
              </span>
            ) : null}
          </div>
        );
      })}
    </>
  );
}

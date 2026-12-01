import { differenceInCalendarDays } from "date-fns";
import { useTranslation } from "react-i18next";
import { formatDateShort } from "@/lib/format";

type DragDatePillProps = {
  start: Date;
  end: Date;
  /** Left edge of the bar being dragged, in track pixels. */
  x: number;
  /** Top of the bar; the pill floats just above it. */
  top: number;
};

/**
 * The dates a bar will get, shown above it while it is dragged, so the drop
 * lands on a day the user chose instead of one guessed from the grid.
 */
export function DragDatePill({ start, end, x, top }: DragDatePillProps) {
  const { t } = useTranslation();
  const days = differenceInCalendarDays(end, start) + 1;
  const sameDay = days <= 1;

  return (
    <span
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute z-40 -translate-y-full whitespace-nowrap rounded-md bg-foreground px-1.5 py-0.5 font-medium text-[11px] text-background tabular-nums shadow-md"
      style={{ left: x, top: top - 4 }}
    >
      {sameDay
        ? formatDateShort(start)
        : t("tasks:milestones.dragRange", {
            start: formatDateShort(start),
            end: formatDateShort(end),
            count: days,
          })}
    </span>
  );
}

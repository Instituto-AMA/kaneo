import { ChevronLeft, ChevronRight } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { CALENDAR_DOT_CLASSES } from "./calendar-dot-tone";

type CalendarToolbarProps = {
  visibleMonth: Date;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
};

export default function CalendarToolbar({
  visibleMonth,
  onPreviousMonth,
  onNextMonth,
  onToday,
}: CalendarToolbarProps): JSX.Element {
  const { t } = useTranslation();

  const legendItems = [
    { tone: "scheduled" as const, label: t("tasks:calendar.legendScheduled") },
    {
      tone: "inProgress" as const,
      label: t("tasks:calendar.legendInProgress"),
    },
    { tone: "overdue" as const, label: t("tasks:calendar.legendOverdue") },
    { tone: "done" as const, label: t("tasks:calendar.legendDone") },
  ];

  return (
    <div className="border-b border-border/80 px-3 py-2 sm:px-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <h1 className="sr-only">{t("tasks:calendar.title")}</h1>
          <span
            className="truncate text-sm font-semibold capitalize tracking-tight text-foreground sm:text-base"
            data-testid="calendar-month-label"
          >
            {formatDate(visibleMonth, { month: "long", year: "numeric" })}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div
            aria-hidden="true"
            className="hidden items-center gap-3 text-[11px] text-muted-foreground lg:flex"
          >
            {legendItems.map((item) => (
              <span
                key={item.tone}
                className="inline-flex items-center gap-1.5"
              >
                <span
                  className={cn(
                    "size-2 rounded-full",
                    CALENDAR_DOT_CLASSES[item.tone],
                  )}
                />
                <span>{item.label}</span>
              </span>
            ))}
          </div>

          <div className="inline-flex items-center rounded-lg border border-border/80 bg-background p-0.5 shadow-2xs">
            <Button
              variant="ghost"
              size="icon-xs"
              className="size-7 rounded-md"
              aria-label={t("tasks:calendar.previousMonth")}
              onClick={onPreviousMonth}
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="xs"
              className="h-7 rounded-md px-2.5 text-xs font-medium"
              onClick={onToday}
            >
              {t("tasks:calendar.today")}
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              className="size-7 rounded-md"
              aria-label={t("tasks:calendar.nextMonth")}
              onClick={onNextMonth}
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

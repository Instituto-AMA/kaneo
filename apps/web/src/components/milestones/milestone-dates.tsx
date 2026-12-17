import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { formatDateMedium } from "@/lib/format";

type MilestoneDatesProps = {
  startDate: string | null;
  targetDate: string | null;
  isOverdue: boolean;
};

export function MilestoneDates({
  startDate,
  targetDate,
  isOverdue,
}: MilestoneDatesProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n?.language;

  if (!startDate && !targetDate) {
    return (
      <span className="text-xs text-muted-foreground">
        {t("tasks:milestones.noDate")}
      </span>
    );
  }

  const start = startDate ? formatDateMedium(startDate, locale) : null;
  const target = targetDate ? formatDateMedium(targetDate, locale) : null;

  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="truncate text-xs text-muted-foreground">
        {start && target
          ? t("tasks:milestones.dateRange", { start, end: target })
          : (start ?? target)}
      </span>
      {isOverdue ? (
        <Badge variant="error" className="shrink-0">
          {t("tasks:milestones.overdue")}
        </Badge>
      ) : null}
    </span>
  );
}

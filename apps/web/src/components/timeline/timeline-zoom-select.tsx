import { useTranslation } from "react-i18next";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TimelineZoom } from "./timeline-scale";

type TimelineZoomSelectProps = {
  value: TimelineZoom;
  onChange: (zoom: TimelineZoom) => void;
};

export function TimelineZoomSelect({
  value,
  onChange,
}: TimelineZoomSelectProps) {
  const { t } = useTranslation();

  const options: { value: TimelineZoom; label: string }[] = [
    { value: "week", label: t("tasks:milestones.zoomWeek") },
    { value: "month", label: t("tasks:milestones.zoomMonth") },
    { value: "quarter", label: t("tasks:milestones.zoomQuarter") },
    { value: "year", label: t("tasks:milestones.zoomYear") },
  ];

  return (
    <Select
      value={value}
      onValueChange={(next) => {
        if (next) {
          onChange(next as TimelineZoom);
        }
      }}
    >
      <SelectTrigger
        aria-label={t("tasks:milestones.zoom")}
        className="h-7 min-h-7 w-auto min-w-24 text-xs sm:min-h-7 sm:text-xs"
        size="sm"
      >
        <SelectValue>
          {options.find((option) => option.value === value)?.label}
        </SelectValue>
      </SelectTrigger>
      <SelectPopup>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  );
}

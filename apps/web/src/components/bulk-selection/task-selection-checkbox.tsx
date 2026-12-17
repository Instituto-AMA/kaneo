import { useTranslation } from "react-i18next";
import { CheckboxMark } from "@/components/custom-fields/checkbox-mark";
import { cn } from "@/lib/cn";

type TaskSelectionCheckboxProps = {
  taskId: string;
  taskTitle: string;
  selected: boolean;
  canSelect?: boolean;
  onToggle: (taskId: string) => void;
  onSelectRange: (taskId: string) => void;
  stopPointerDown?: boolean;
  className?: string;
};

export function TaskSelectionCheckbox({
  taskId,
  taskTitle,
  selected,
  canSelect = true,
  onToggle,
  onSelectRange,
  stopPointerDown = false,
  className,
}: TaskSelectionCheckboxProps) {
  const { t } = useTranslation();

  if (!canSelect && !selected) return null;

  return (
    <button
      type="button"
      aria-label={t("tasks:bulk.toggleSelection", { title: taskTitle })}
      aria-pressed={selected}
      onClick={(event) => {
        event.stopPropagation();
        if (event.shiftKey) {
          onSelectRange(taskId);
        } else {
          onToggle(taskId);
        }
      }}
      onPointerDown={
        stopPointerDown ? (event) => event.stopPropagation() : undefined
      }
      className={cn(
        "flex items-center justify-center rounded-[4px] outline-none transition-opacity focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "opacity-100" : "opacity-0 pointer-coarse:opacity-100",
        className,
      )}
    >
      <CheckboxMark checked={selected} className="size-3.5 shrink-0" />
    </button>
  );
}

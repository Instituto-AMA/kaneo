import { Check, Triangle } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/components/project/error-message";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import useUpdateTaskEstimate from "@/hooks/mutations/task/use-update-task-estimate";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { cn } from "@/lib/cn";
import { toast } from "@/lib/toast";
import type Task from "@/types/task";

export const ESTIMATE_SHORTCUT_POINTS = [1, 2, 3, 5, 8, 13, 21] as const;

type TaskEstimatePopoverProps = {
  task: Task;
  children: React.ReactNode;
};

export default function TaskEstimatePopover({
  task,
  children,
}: TaskEstimatePopoverProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [draftValue, setDraftValue] = useState("");
  const { mutateAsync: updateTaskEstimate } = useUpdateTaskEstimate();
  const { canUpdateTasks } = useWorkspacePermission();

  if (!canUpdateTasks()) return <>{children}</>;

  const currentEstimate = task.estimate === undefined ? null : task.estimate;

  const applyEstimate = async (next: number | null) => {
    setOpen(false);
    setDraftValue("");
    if (next === currentEstimate) return;
    try {
      await updateTaskEstimate({
        taskId: task.id,
        projectId: task.projectId,
        estimate: next,
      });
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:estimate.updateError")));
    }
  };

  const parsedCustom = (() => {
    const trimmed = draftValue.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const num = Number(trimmed);
    return num >= 0 && num <= 100 ? num : null;
  })();

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        setDraftValue(
          nextOpen && currentEstimate !== null ? String(currentEstimate) : "",
        );
      }}
    >
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-60 p-0" align="start">
        <form
          className="flex h-10 items-center gap-1.5 border-border/80 border-b px-2.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (parsedCustom !== null) {
              void applyEstimate(parsedCustom);
            }
          }}
        >
          <input
            type="number"
            min={0}
            max={100}
            step={1}
            autoFocus
            value={draftValue}
            onChange={(event) => setDraftValue(event.target.value)}
            aria-label={t("tasks:estimate.customPlaceholder")}
            placeholder={t("tasks:estimate.customPlaceholder")}
            className="h-7 min-w-0 flex-1 bg-transparent px-1 text-[13px] text-foreground tabular-nums outline-none placeholder:text-muted-foreground"
          />
          {parsedCustom !== null && (
            <Button type="submit" size="xs" variant="secondary">
              {t("tasks:estimate.applyPoints", { count: parsedCustom })}
            </Button>
          )}
        </form>
        <div className="p-1">
          {ESTIMATE_SHORTCUT_POINTS.map((pts) => {
            const selected = currentEstimate === pts;
            return (
              <button
                key={pts}
                type="button"
                onClick={() => void applyEstimate(pts)}
                className={cn(
                  "flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] text-foreground outline-none hover:bg-accent focus-visible:bg-accent",
                  selected && "bg-accent/50 font-medium",
                )}
              >
                <Triangle className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="flex-1 tabular-nums">
                  {t("tasks:estimate.pointsCount", { count: pts })}
                </span>
                {selected && (
                  <Check
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-muted-foreground"
                  />
                )}
              </button>
            );
          })}
          <div className="my-1 h-px bg-border/60" />
          <button
            type="button"
            onClick={() => void applyEstimate(null)}
            className={cn(
              "flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground",
              currentEstimate === null && "text-foreground",
            )}
          >
            <span className="flex-1">{t("tasks:estimate.noEstimate")}</span>
            {currentEstimate === null && (
              <Check
                aria-hidden="true"
                className="size-3.5 shrink-0 text-muted-foreground"
              />
            )}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

import { ArrowRight, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type BacklogToolbarActionsProps = {
  onPlan?: () => void;
  onMoveAll?: () => void;
  moveAllDisabled: boolean;
  canPlan?: boolean;
  canMoveAll?: boolean;
};

export function BacklogToolbarActions({
  onPlan,
  onMoveAll,
  moveAllDisabled,
  canPlan = true,
  canMoveAll = true,
}: BacklogToolbarActionsProps) {
  const { t } = useTranslation();
  const planLabel = t("tasks:backlog.plan");
  const moveAllLabel = t("tasks:backlog.moveAllTooltip");

  return (
    <>
      {canPlan && onPlan && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={planLabel}
                onClick={onPlan}
              />
            }
          >
            <Plus />
          </TooltipTrigger>
          <TooltipContent>{planLabel}</TooltipContent>
        </Tooltip>
      )}
      {canMoveAll && onMoveAll && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={moveAllLabel}
                onClick={onMoveAll}
                disabled={moveAllDisabled}
              />
            }
          >
            <ArrowRight />
          </TooltipTrigger>
          <TooltipContent>{moveAllLabel}</TooltipContent>
        </Tooltip>
      )}
    </>
  );
}

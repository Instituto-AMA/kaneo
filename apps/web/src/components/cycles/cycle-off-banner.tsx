import { CalendarOff, Play } from "lucide-react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/components/project/error-message";
import { Button } from "@/components/ui/button";
import useUpdateCycle from "@/hooks/mutations/cycle/use-update-cycle";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { toast } from "@/lib/toast";
import type { CycleWithProgress } from "@/types/cycle";
import { formatCycleDateRange, formatCycleTitle } from "./cycle-format";

type CycleOffBannerProps = {
  cycle: CycleWithProgress;
  nextActiveCycle: CycleWithProgress | null;
};

export function CycleOffBanner({
  cycle,
  nextActiveCycle,
}: CycleOffBannerProps) {
  const { t } = useTranslation();
  const { canUpdateProjects } = useWorkspacePermission();
  const { mutateAsync: updateCycle, isPending } = useUpdateCycle(
    cycle.projectId,
  );

  const fallback = (num: number) =>
    t("tasks:cycles.numberedTitle", { number: num });

  const handleResume = async () => {
    try {
      await updateCycle({ id: cycle.id, isOff: false });
      toast.success(t("tasks:cycles.offResumed"));
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:cycles.updateError")));
    }
  };

  return (
    <section className="flex flex-col gap-3 border-border/70 border-b py-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border/80 bg-muted/40 text-muted-foreground">
            <CalendarOff className="size-4" />
          </div>
          <div className="flex max-w-[62ch] flex-col gap-1">
            <h2 className="font-medium text-foreground text-sm">
              {t("tasks:cycles.offBanner.title")}
            </h2>
            <p className="text-[13px] text-muted-foreground">
              {nextActiveCycle
                ? t("tasks:cycles.offBanner.descriptionWithNext", {
                    nextTitle: formatCycleTitle(nextActiveCycle, fallback),
                    nextDates: formatCycleDateRange(
                      nextActiveCycle.startsOn,
                      nextActiveCycle.endsOn,
                    ),
                  })
                : t("tasks:cycles.offBanner.description")}
            </p>
          </div>
        </div>

        {cycle.status !== "closed" && canUpdateProjects() && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => void handleResume()}
          >
            <Play />
            {t("tasks:cycles.offBanner.resume")}
          </Button>
        )}
      </div>
    </section>
  );
}

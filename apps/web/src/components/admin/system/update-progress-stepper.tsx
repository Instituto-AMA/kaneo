import {
  AlertTriangleIcon,
  CheckIcon,
  LoaderCircleIcon,
  ShieldAlertIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SelfUpdatePhase } from "@/fetchers/admin/get-admin-system-updates";
import { cn } from "@/lib/cn";

type UpdateProgressStepperProps = {
  status: SelfUpdatePhase;
  targetVersion: string;
  phaseDetail: string | null;
  error: string | null;
  elapsedSeconds: number;
};

const PHASE_ORDER: Record<SelfUpdatePhase, number> = {
  idle: -1,
  pulling: 0,
  starting: 1,
  verifying: 2,
  completed: 4,
  rolled_back: 2,
  failed: 1,
};

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function UpdateProgressStepper({
  status,
  targetVersion,
  phaseDetail,
  error,
  elapsedSeconds,
}: UpdateProgressStepperProps) {
  const { t } = useTranslation();
  const activeIndex = PHASE_ORDER[status];
  const isErrorState = status === "failed" || status === "rolled_back";

  const statusLabels: Record<SelfUpdatePhase, string> = {
    idle: t("settings:adminSystem.instance.updates.status.pulling", {
      version: targetVersion,
    }),
    pulling: t("settings:adminSystem.instance.updates.status.pulling", {
      version: targetVersion,
    }),
    starting: t("settings:adminSystem.instance.updates.status.starting", {
      version: targetVersion,
    }),
    verifying: t("settings:adminSystem.instance.updates.status.verifying", {
      version: targetVersion,
    }),
    completed: t("settings:adminSystem.instance.updates.status.completed", {
      version: targetVersion,
    }),
    rolled_back: t("settings:adminSystem.instance.updates.status.rolled_back", {
      version: targetVersion,
    }),
    failed: t("settings:adminSystem.instance.updates.status.failed", {
      version: targetVersion,
    }),
  };

  const steps = [
    {
      id: "pull",
      label: t("settings:adminSystem.instance.updates.steps.pull", {
        version: targetVersion,
      }),
    },
    {
      id: "start",
      label: t("settings:adminSystem.instance.updates.steps.start"),
    },
    {
      id: "verify",
      label: t("settings:adminSystem.instance.updates.steps.verify"),
    },
    {
      id: "complete",
      label: t("settings:adminSystem.instance.updates.steps.complete"),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-lg border border-border/80 bg-muted/40 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          {status === "completed" ? (
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-success/15 text-success-foreground">
              <CheckIcon className="size-3.5" aria-hidden="true" />
            </span>
          ) : isErrorState ? (
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive-foreground">
              {status === "rolled_back" ? (
                <ShieldAlertIcon className="size-3.5" aria-hidden="true" />
              ) : (
                <AlertTriangleIcon className="size-3.5" aria-hidden="true" />
              )}
            </span>
          ) : (
            <LoaderCircleIcon
              className="size-4 shrink-0 animate-spin text-info-foreground"
              aria-hidden="true"
            />
          )}
          <div className="flex min-h-[34px] min-w-0 flex-col justify-center">
            <p
              aria-live="polite"
              className="truncate text-xs font-medium text-foreground"
            >
              {statusLabels[status]}
            </p>
            {(error ?? phaseDetail) ? (
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {error ?? phaseDetail}
              </p>
            ) : null}
          </div>
        </div>
        <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
          {formatElapsed(elapsedSeconds)}
        </span>
      </div>

      <ol className="space-y-2.5 pl-1">
        {steps.map((step, index) => {
          const isDone =
            status === "completed" || (!isErrorState && index < activeIndex);
          const isCurrent = !isErrorState && index === activeIndex;
          const isFailedStep = isErrorState && index === activeIndex;

          return (
            <li key={step.id} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-medium transition-colors duration-200",
                  isDone &&
                    "border-success/40 bg-success/15 text-success-foreground",
                  isCurrent && "border-info/50 bg-info/15 text-info-foreground",
                  isFailedStep &&
                    "border-destructive/50 bg-destructive/15 text-destructive-foreground",
                  !isDone &&
                    !isCurrent &&
                    !isFailedStep &&
                    "border-border bg-background text-muted-foreground",
                )}
              >
                {isDone ? (
                  <CheckIcon className="size-3" />
                ) : isCurrent ? (
                  <LoaderCircleIcon className="size-3 animate-spin" />
                ) : (
                  <span className="tabular-nums">{index + 1}</span>
                )}
              </span>
              <span
                className={cn(
                  "text-xs transition-colors duration-200",
                  isDone || isCurrent
                    ? "font-medium text-foreground"
                    : "text-muted-foreground",
                  isFailedStep && "font-medium text-destructive-foreground",
                )}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

import { CalendarOff, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/components/project/error-message";
import { Button } from "@/components/ui/button";
import useUpdateCycle from "@/hooks/mutations/cycle/use-update-cycle";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { formatDateMedium } from "@/lib/format";
import { toast } from "@/lib/toast";
import type { CycleWithProgress } from "@/types/cycle";
import type Task from "@/types/task";
import { CycleBacklogPicker } from "./cycle-backlog-picker";
import { CycleEditDialog } from "./cycle-edit-dialog";
import {
  diffIsoDays,
  formatCycleDateRange,
  formatCycleTitle,
} from "./cycle-format";

type CycleHeaderProps = {
  cycle: CycleWithProgress;
  today: string;
  projectSlug?: string;
  candidateTasks: Task[];
  minStartsOn?: string;
  hasFollowingCycles?: boolean;
};

export function CycleHeader({
  cycle,
  today,
  projectSlug,
  candidateTasks,
  minStartsOn,
  hasFollowingCycles = false,
}: CycleHeaderProps) {
  const { t } = useTranslation();
  const { canUpdateProjects, canUpdateTasks } = useWorkspacePermission();
  const { mutateAsync: updateCycle } = useUpdateCycle(cycle.projectId);
  const canEditCycle = canUpdateProjects();

  const defaultTitle = t("tasks:cycles.numberedTitle", {
    number: cycle.number,
  });
  const displayTitle = formatCycleTitle(cycle, () => defaultTitle);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(cycle.name ?? "");
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState(cycle.description ?? "");
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  useEffect(() => {
    setEditingTitle(false);
    setTitleDraft(cycle.name ?? "");
    setEditingDesc(false);
    setDescDraft(cycle.description ?? "");
  }, [cycle.id, cycle.name, cycle.description]);

  const saveTitle = async () => {
    setEditingTitle(false);
    const next = titleDraft.trim() || null;
    if (next === (cycle.name ?? null)) return;
    try {
      await updateCycle({ id: cycle.id, name: next });
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:cycles.updateError")));
    }
  };

  const saveDesc = async () => {
    setEditingDesc(false);
    const next = descDraft.trim() || null;
    if (next === (cycle.description ?? null)) return;
    try {
      await updateCycle({ id: cycle.id, description: next });
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:cycles.updateError")));
    }
  };

  const timingLabel = (() => {
    if (cycle.status === "closed" && cycle.closedAt) {
      return t("tasks:cycles.closedOn", {
        date: formatDateMedium(cycle.closedAt),
      });
    }
    if (cycle.status === "upcoming") {
      const daysUntil = Math.max(0, diffIsoDays(today, cycle.startsOn));
      return t("tasks:cycles.startsInDays", { count: daysUntil });
    }
    const daysLeft = Math.max(0, diffIsoDays(today, cycle.endsOn));
    return t("tasks:cycles.daysRemaining", { count: daysLeft });
  })();

  return (
    <header className="flex flex-col gap-2 border-border/70 border-b pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
          {editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              placeholder={defaultTitle}
              aria-label={t("tasks:cycles.nameLabel")}
              onChange={(event) => setTitleDraft(event.target.value)}
              onBlur={() => void saveTitle()}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void saveTitle();
                } else if (event.key === "Escape") {
                  setEditingTitle(false);
                  setTitleDraft(cycle.name ?? "");
                }
              }}
              className="min-w-0 flex-1 rounded-md border border-ring bg-transparent px-1.5 py-0.5 font-semibold text-base text-foreground outline-none"
            />
          ) : canEditCycle ? (
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              className="-mx-1.5 truncate rounded-md px-1.5 py-0.5 text-left font-semibold text-base text-foreground outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
            >
              {displayTitle}
            </button>
          ) : (
            <h1 className="truncate font-semibold text-base text-foreground">
              {displayTitle}
            </h1>
          )}

          <span className="shrink-0 text-muted-foreground text-xs">
            {formatCycleDateRange(cycle.startsOn, cycle.endsOn)} · {timingLabel}
          </span>

          {cycle.isOff && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-medium text-[11px] text-muted-foreground">
              <CalendarOff className="size-3" />
              {t("tasks:cycles.offBadge")}
            </span>
          )}

          {cycle.isManual && !cycle.isOff && (
            <span className="shrink-0 rounded bg-muted/70 px-1.5 py-0.5 font-medium text-[11px] text-muted-foreground">
              {t("tasks:cycles.manualBadge")}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {cycle.status !== "closed" && canEditCycle && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => setEditDialogOpen(true)}
            >
              <SlidersHorizontal />
              {t("tasks:cycles.editAction")}
            </Button>
          )}

          {cycle.status !== "closed" && !cycle.isOff && canUpdateTasks() && (
            <CycleBacklogPicker
              cycleId={cycle.id}
              projectId={cycle.projectId}
              projectSlug={projectSlug}
              candidateTasks={candidateTasks}
            />
          )}
        </div>
      </div>

      {canEditCycle && cycle.status !== "closed" && (
        <CycleEditDialog
          cycle={cycle}
          minStartsOn={minStartsOn}
          hasFollowingCycles={hasFollowingCycles}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
        />
      )}

      {editingDesc ? (
        <textarea
          autoFocus
          rows={2}
          value={descDraft}
          placeholder={t("tasks:cycles.descriptionPlaceholder")}
          aria-label={t("tasks:cycles.descriptionPlaceholder")}
          onChange={(event) => setDescDraft(event.target.value)}
          onBlur={() => void saveDesc()}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setEditingDesc(false);
              setDescDraft(cycle.description ?? "");
            } else if (
              event.key === "Enter" &&
              (event.metaKey || event.ctrlKey)
            ) {
              event.preventDefault();
              void saveDesc();
            }
          }}
          className="max-w-[70ch] rounded-md border border-ring bg-transparent px-2 py-1 text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
        />
      ) : cycle.description ? (
        canEditCycle ? (
          <button
            type="button"
            onClick={() => setEditingDesc(true)}
            className="-mx-1.5 max-w-[70ch] rounded-md px-1.5 py-0.5 text-left text-[13px] text-muted-foreground outline-none hover:bg-accent/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {cycle.description}
          </button>
        ) : (
          <p className="max-w-[70ch] text-[13px] text-muted-foreground">
            {cycle.description}
          </p>
        )
      ) : canEditCycle ? (
        <button
          type="button"
          onClick={() => setEditingDesc(true)}
          className="w-fit text-[12px] text-muted-foreground outline-none hover:text-foreground focus-visible:underline"
        >
          {t("tasks:cycles.addDescription")}
        </button>
      ) : null}
    </header>
  );
}

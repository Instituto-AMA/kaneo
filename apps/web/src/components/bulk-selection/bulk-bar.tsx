import {
  Archive,
  ArrowDownToLine,
  ArrowUpToLine,
  CircleDot,
  IterationCw,
  Milestone,
  Trash2,
  Triangle,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { OptionMenuItem } from "@/components/common/option-menu/option-menu-item";
import { PriorityGlyph } from "@/components/task-chips/priority-glyph";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/cn";
import { Toolbar } from "../ui/toolbar";
import { barButtonClass } from "./bar-button-class";
import { BarTooltip } from "./bar-tooltip";
import {
  BulkActionCommand,
  type BulkCommandGroup,
  type BulkCommandItem,
} from "./bulk-action-command";
import { BulkCountChip } from "./bulk-count-chip";
import { BulkDeleteConfirm } from "./bulk-delete-confirm";
import { BulkDueDatePopover } from "./bulk-due-date-popover";
import { BulkLabelsPopover } from "./bulk-labels-popover";
import { BulkMoreMenu } from "./bulk-more-menu";
import { BulkOptionPopover } from "./bulk-option-popover";
import { useBulkRequestStore } from "./bulk-request-store";
import { toolbarPresenceClass } from "./toolbar-presence-class";
import { useBulkActions } from "./use-bulk-actions";
import { useBulkOptions } from "./use-bulk-options";
import { useBulkSelectionKeys } from "./use-bulk-selection-keys";
import { useToolbarPresence } from "./use-toolbar-presence";

type BulkBarProps = {
  variant: "board" | "backlog";
  selectedTaskIds: Set<string>;
  clearSelection: () => void;
  selectAll: () => void;
  getFocusedTaskId: () => string | null;
};

const toCommandItems = (
  prefix: string,
  options: OptionMenuItem[],
  run: (value: string) => unknown,
): BulkCommandItem[] =>
  options.map((option) => ({
    value: `${prefix}-${option.value}`,
    label: option.label,
    icon: option.icon,
    onRun: () => void run(option.value),
  }));

export function BulkBar({
  variant,
  selectedTaskIds,
  clearSelection,
  selectAll,
  getFocusedTaskId,
}: BulkBarProps) {
  const { t } = useTranslation();
  const actions = useBulkActions(selectedTaskIds, clearSelection);
  const options = useBulkOptions(actions);
  const { mounted, hidden, displayCount } = useToolbarPresence(actions.count);
  const [commandOpen, setCommandOpen] = useState(false);
  useBulkSelectionKeys({
    hasSelection: actions.count > 0,
    selectAll,
    clearSelection,
  });
  const request = useBulkRequestStore((state) => state.request);

  useEffect(() => {
    if (actions.count === 0) useBulkRequestStore.getState().release();
  }, [actions.count]);

  useEffect(() => {
    if (request !== "delete" || actions.count === 0) return;
    useBulkRequestStore.getState().consume();
    actions.deleteConfirm.request();
  }, [request, actions]);

  const focusedTaskElement = () => {
    const taskId = getFocusedTaskId();
    return taskId
      ? document.querySelector<HTMLElement>(`[data-task-id="${taskId}"]`)
      : null;
  };

  const dismissTemporary = () => {
    const { temporaryTaskId, release } = useBulkRequestStore.getState();
    release();
    if (
      temporaryTaskId &&
      selectedTaskIds.size === 1 &&
      selectedTaskIds.has(temporaryTaskId)
    )
      clearSelection();
  };

  const can = actions.permissions;
  if (!mounted) return null;
  if (!can.edit && !can.delete && !can.assign && !can.labels) return null;

  const groups: BulkCommandGroup[] = [
    variant === "board" && can.edit
      ? {
          value: "status",
          label: t("tasks:bulk.changeStatus"),
          items: toCommandItems(
            "status",
            options.columnOptions,
            actions.changeStatus,
          ),
        }
      : null,
    can.edit
      ? {
          value: "priority",
          label: t("tasks:bulk.setPriority"),
          items: toCommandItems(
            "priority",
            options.priorityOptions,
            actions.setPriority,
          ),
        }
      : null,
    can.edit
      ? {
          value: "milestone",
          label: t("tasks:milestones.bulkSet"),
          items: toCommandItems(
            "milestone",
            options.milestoneOptions,
            (value) => actions.setMilestone(value === "none" ? null : value),
          ),
        }
      : null,
    can.edit && options.cyclesEnabled
      ? {
          value: "cycle",
          label: t("tasks:cycles.bulkSet"),
          items: toCommandItems("cycle", options.cycleOptions, (value) =>
            actions.setCycle(value === "none" ? null : value),
          ),
        }
      : null,
    can.edit
      ? {
          value: "estimate",
          label: t("tasks:estimate.bulkSet"),
          items: toCommandItems("estimate", options.estimateOptions, (value) =>
            actions.setEstimate(value === "none" ? null : Number(value)),
          ),
        }
      : null,
    can.assign
      ? {
          value: "assign",
          label: t("tasks:bulk.assignTo"),
          items: toCommandItems(
            "assign",
            options.memberOptions,
            actions.assign,
          ),
        }
      : null,
    can.labels
      ? {
          value: "label",
          label: t("tasks:bulk.addLabel"),
          items: toCommandItems(
            "label",
            options.labelOptions,
            actions.addLabel,
          ),
        }
      : null,
    can.labels
      ? {
          value: "remove-label",
          label: t("tasks:bulk.removeLabel"),
          items: toCommandItems(
            "remove-label",
            options.removableLabelOptions,
            actions.removeLabel,
          ),
        }
      : null,
    can.edit || can.delete
      ? {
          value: "actions",
          label: t("tasks:bulk.actions"),
          items: [
            ...(can.edit
              ? [
                  {
                    value: "bulk-archive",
                    label: t("tasks:bulk.archive"),
                    icon: <Archive className="size-4 text-muted-foreground" />,
                    onRun: () => void actions.archive(),
                  },
                ]
              : []),
            ...(can.delete
              ? [
                  {
                    value: "bulk-delete",
                    label: t("tasks:bulk.delete"),
                    icon: <Trash2 className="size-4 text-muted-foreground" />,
                    onRun: actions.deleteConfirm.request,
                  },
                ]
              : []),
          ],
        }
      : null,
  ].filter((group): group is BulkCommandGroup => Boolean(group?.items.length));

  const moveLabel =
    variant === "board"
      ? t("tasks:bulk.moveToBacklog")
      : t("tasks:bulk.moveToBoard");

  const hasPickers = can.edit || can.assign || can.labels;

  return (
    <div
      inert={hidden}
      className={cn(
        "-translate-x-1/2 fixed bottom-6 left-1/2 z-50 w-max max-w-[calc(100vw-1.5rem)] transition-[translate,opacity,visibility] ease-out sm:max-w-[calc(100vw-2rem)]",
        toolbarPresenceClass(hidden),
      )}
    >
      <TooltipProvider delay={200}>
        <Toolbar className="h-10 max-w-full items-center gap-1 rounded-xl border-border/80 bg-popover px-1.5 py-0 shadow-lg/8 max-sm:h-11">
          <BulkCountChip count={displayCount} onClear={clearSelection} />
          {hasPickers && (
            <div className="ms-0.5 flex min-w-0 items-center gap-0.5 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {variant === "board" && can.edit && (
                <BulkOptionPopover
                  icon={<CircleDot />}
                  label={t("tasks:status.label")}
                  placeholder={t("tasks:bulk.statusPlaceholder")}
                  options={options.columnOptions}
                  onSelect={(value) => void actions.changeStatus(value)}
                  picker="status"
                  shortcutId="changeStatus"
                  onDismiss={dismissTemporary}
                  returnFocus={focusedTaskElement}
                />
              )}
              {can.edit && (
                <BulkOptionPopover
                  icon={<PriorityGlyph priority="high" />}
                  label={t("tasks:priority.label")}
                  placeholder={t("tasks:bulk.priorityPlaceholder")}
                  options={options.priorityOptions}
                  onSelect={(value) => void actions.setPriority(value)}
                  picker="priority"
                  shortcutId="changePriority"
                  onDismiss={dismissTemporary}
                  returnFocus={focusedTaskElement}
                />
              )}
              {can.assign && (
                <BulkOptionPopover
                  icon={<UserRound />}
                  label={t("tasks:assignee.label")}
                  placeholder={t("tasks:bulk.assigneePlaceholder")}
                  options={options.memberOptions}
                  onSelect={(value) => void actions.assign(value)}
                  picker="assignee"
                  shortcutId="assignTask"
                  onDismiss={dismissTemporary}
                  returnFocus={focusedTaskElement}
                />
              )}
              {can.labels && (
                <BulkLabelsPopover
                  addOptions={options.labelOptions}
                  removeOptions={options.removableLabelOptions}
                  onAdd={(value) => void actions.addLabel(value)}
                  onRemove={(value) => void actions.removeLabel(value)}
                  onDismiss={dismissTemporary}
                  returnFocus={focusedTaskElement}
                />
              )}
              {can.edit && (
                <BulkDueDatePopover
                  onSelect={(date) =>
                    void actions.setDueDate(date ?? undefined)
                  }
                  onDismiss={dismissTemporary}
                  returnFocus={focusedTaskElement}
                />
              )}
              {can.edit && (
                <BulkOptionPopover
                  icon={<Milestone />}
                  label={t("tasks:milestones.label")}
                  placeholder={t("tasks:milestones.searchPlaceholder")}
                  options={options.milestoneOptions}
                  onSelect={(value) =>
                    void actions.setMilestone(value === "none" ? null : value)
                  }
                  picker="milestone"
                  onDismiss={dismissTemporary}
                  returnFocus={focusedTaskElement}
                />
              )}
              {can.edit && (options.cyclesEnabled || request === "cycle") && (
                <BulkOptionPopover
                  icon={<IterationCw />}
                  label={t("tasks:cycles.label")}
                  placeholder={t("tasks:cycles.searchPlaceholder")}
                  options={options.cycleOptions}
                  onSelect={(value) =>
                    void actions.setCycle(value === "none" ? null : value)
                  }
                  picker="cycle"
                  shortcutId="setCycle"
                  onDismiss={dismissTemporary}
                  returnFocus={focusedTaskElement}
                />
              )}
              {can.edit && (
                <BulkOptionPopover
                  icon={<Triangle />}
                  label={t("tasks:estimate.label")}
                  placeholder={t("tasks:estimate.customPlaceholder")}
                  options={options.estimateOptions}
                  onSelect={(value) =>
                    void actions.setEstimate(
                      value === "none" ? null : Number(value),
                    )
                  }
                  picker="estimate"
                  shortcutId="setEstimate"
                  onDismiss={dismissTemporary}
                  returnFocus={focusedTaskElement}
                />
              )}
              {can.edit && (
                <>
                  <div
                    aria-hidden="true"
                    className="mx-1 h-4 w-px shrink-0 bg-border/70"
                  />
                  {variant === "board" ? (
                    <BarTooltip label={moveLabel} onlyWhenCompact>
                      <button
                        type="button"
                        onClick={() => void actions.moveToBacklog()}
                        className={barButtonClass}
                      >
                        <ArrowDownToLine />
                        <span className="max-lg:sr-only">{moveLabel}</span>
                      </button>
                    </BarTooltip>
                  ) : (
                    <BulkOptionPopover
                      icon={<ArrowUpToLine />}
                      label={moveLabel}
                      placeholder={t("tasks:bulk.columnPlaceholder")}
                      options={options.columnOptions}
                      onSelect={(value) => void actions.moveToBoard(value)}
                      picker="status"
                      shortcutId="changeStatus"
                      showLabel
                      onDismiss={dismissTemporary}
                      returnFocus={focusedTaskElement}
                    />
                  )}
                </>
              )}
            </div>
          )}
          {groups.length > 0 && (
            <BulkMoreMenu
              onSearch={() => setCommandOpen(true)}
              onArchive={can.edit ? () => void actions.archive() : undefined}
              onDelete={can.delete ? actions.deleteConfirm.request : undefined}
            />
          )}
        </Toolbar>
      </TooltipProvider>

      <BulkActionCommand
        open={commandOpen}
        onOpenChange={setCommandOpen}
        groups={groups}
      />

      <BulkDeleteConfirm
        open={actions.deleteConfirm.open}
        count={actions.deleteConfirm.count}
        pending={actions.deleteConfirm.pending}
        onOpenChange={(open) => {
          actions.deleteConfirm.onOpenChange(open);
          if (!open) dismissTemporary();
        }}
        onConfirm={() => void actions.deleteConfirm.confirm()}
      />
    </div>
  );
}

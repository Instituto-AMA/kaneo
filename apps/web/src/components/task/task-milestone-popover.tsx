import { Milestone, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionMenu } from "@/components/common/option-menu/option-menu";
import type { OptionMenuItem } from "@/components/common/option-menu/option-menu-item";
import { errorMessage } from "@/components/project/error-message";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import useCreateMilestone from "@/hooks/mutations/milestone/use-create-milestone";
import useUpdateTaskMilestone from "@/hooks/mutations/task/use-update-task-milestone";
import useGetMilestones from "@/hooks/queries/milestone/use-get-milestones";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { toast } from "@/lib/toast";
import type Task from "@/types/task";

type TaskMilestonePopoverProps = {
  task: Task;
  children: React.ReactNode;
};

export default function TaskMilestonePopover({
  task,
  children,
}: TaskMilestonePopoverProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const {
    data: milestones = [],
    isLoading,
    isError,
  } = useGetMilestones(task.projectId);
  const { mutateAsync: updateTaskMilestone, isPending: isUpdating } =
    useUpdateTaskMilestone();
  const { mutateAsync: createMilestone, isPending: isCreating } =
    useCreateMilestone();
  const { canUpdateTasks, canUpdateProjects } = useWorkspacePermission();

  if (!canUpdateTasks()) return <>{children}</>;

  const trimmedQuery = query.trim();
  const hasExactMatch = milestones.some(
    (m) => m.name.toLowerCase() === trimmedQuery.toLowerCase(),
  );

  const options: OptionMenuItem[] = [
    {
      value: "__none__",
      label: t("tasks:milestones.noMilestone"),
      selected: !task.milestoneId,
      pinned: true,
    },
    ...milestones.map((m) => ({
      value: m.id,
      label: m.name,
      icon: <Milestone className="size-4" />,
      selected: m.id === task.milestoneId,
    })),
    ...(trimmedQuery && !hasExactMatch && canUpdateProjects()
      ? [
          {
            value: "__create__",
            label: t("tasks:milestones.createNamed", { name: trimmedQuery }),
            icon: <Plus className="size-4" />,
            pinned: true,
          },
        ]
      : []),
  ];

  const handleSelect = async (value: string) => {
    if (isUpdating || isCreating) return;
    setOpen(false);
    setQuery("");
    const current = task.milestoneId ?? "__none__";
    if (value === current) return;
    try {
      if (value === "__none__") {
        await updateTaskMilestone({
          taskId: task.id,
          projectId: task.projectId,
          milestoneId: null,
        });
      } else if (value === "__create__") {
        const created = await createMilestone({
          projectId: task.projectId,
          name: trimmedQuery,
        });
        await updateTaskMilestone({
          taskId: task.id,
          projectId: task.projectId,
          milestoneId: created.id,
        });
      } else {
        await updateTaskMilestone({
          taskId: task.id,
          projectId: task.projectId,
          milestoneId: value,
        });
      }
    } catch (error) {
      toast.error(errorMessage(error, t("tasks:milestones.taskUpdateError")));
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setQuery("");
      }}
    >
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-60 p-0" align="start">
        <OptionMenu
          label={t("tasks:milestones.label")}
          placeholder={t("tasks:milestones.searchPlaceholder")}
          options={options}
          onSelect={(value) => void handleSelect(value)}
          onQueryChange={setQuery}
          status={
            isLoading ? (
              t("common:empty.loading")
            ) : isError ? (
              <span className="text-destructive-foreground">
                {t("common:error.title")}
              </span>
            ) : undefined
          }
        />
      </PopoverContent>
    </Popover>
  );
}

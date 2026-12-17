import { useLocation, useParams } from "@tanstack/react-router";
import { produce } from "immer";
import { CalendarIcon, CircleAlert, SquarePlusIcon, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { CustomFieldChip } from "@/components/custom-fields/custom-field-chip";
import { propertyChipClass } from "@/components/custom-fields/property-chip-class";
import {
  findMissingRequiredFields,
  isCustomFieldValueEmpty,
} from "@/components/custom-fields/missing-required-fields";
import type { CustomFieldDefinition } from "@/components/project/custom-fields/types";
import TaskDescriptionEditor from "@/components/task/task-description-editor";
import TaskDueDatePicker from "@/components/task/task-due-date-picker";
import { TaskRecurrenceBadge } from "@/components/task/task-recurrence-badge";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { DatePickerMenu } from "@/components/common/date-picker/date-picker-menu";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useGetColumns } from "@/hooks/queries/column/use-get-columns";
import useAttachLabelToTask from "@/hooks/mutations/label/use-attach-label-to-task";
import useCreateLabel from "@/hooks/mutations/label/use-create-label";
import useCreateTask from "@/hooks/mutations/task/use-create-task";
import useGetCustomFieldsByProject from "@/hooks/queries/custom-field/use-get-custom-fields-by-project";
import useGetLabelsByWorkspace from "@/hooks/queries/label/use-get-labels-by-workspace";
import useGetProjects from "@/hooks/queries/project/use-get-projects";
import useActiveWorkspace from "@/hooks/queries/workspace/use-active-workspace";
import { useGetActiveWorkspaceUsers } from "@/hooks/queries/workspace-users/use-get-active-workspace-users";
import useGetProjectMembers from "@/hooks/queries/workspace-users/use-get-project-members";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { cn } from "@/lib/cn";
import { uploadDraftAsset } from "@/lib/upload-draft-asset";
import { formatDateMedium } from "@/lib/format";
import { resolveLabelColor } from "@/lib/label-color";
import { toast } from "@/lib/toast";
import { useAutoGrowTextarea } from "@/hooks/use-auto-grow-textarea";
import { stripLineBreaks } from "@/lib/strip-line-breaks";
import { useQueryClient } from "@tanstack/react-query";
import type { ProjectWithTasks } from "@/types/project";
import type Task from "@/types/task";
import type { TaskRecurrence } from "@/types/task/recurrence";
import { CreateTaskAssigneePicker } from "./create-task-pickers/create-task-assignee-picker";
import { CreateTaskCyclePicker } from "./create-task-pickers/create-task-cycle-picker";
import { CreateTaskEstimatePicker } from "./create-task-pickers/create-task-estimate-picker";
import {
  type CreateTaskLabel,
  CreateTaskLabelsPicker,
} from "./create-task-pickers/create-task-labels-picker";
import { CreateTaskMilestonePicker } from "./create-task-pickers/create-task-milestone-picker";
import {
  CreateTaskPriorityPicker,
  type TaskPriority,
} from "./create-task-pickers/create-task-priority-picker";
import { CreateTaskProjectPicker } from "./create-task-pickers/create-task-project-picker";
import { CreateTaskStatusPicker } from "./create-task-pickers/create-task-status-picker";
import { getInitialTaskColumn } from "./initial-task-column";

type CreateTaskModalProps = {
  open: boolean;
  onClose: () => void;
  status?: string;
  projectId?: string;
  instant?: boolean;
  defaultMilestoneId?: string;
  defaultCycleId?: string;
  defaultStartDate?: Date;
  defaultDueDate?: Date;
};

function defaultCustomFieldValue(
  field: CustomFieldDefinition | undefined,
): string {
  return (
    field?.defaultValue ??
    (field?.required && field.type === "boolean" ? "false" : "")
  );
}

function normalizeTask(
  task: Partial<Task> &
    Pick<Task, "id" | "title" | "status" | "projectId" | "createdAt">,
): Task {
  return {
    ...task,
    number: task.number ?? null,
    description: task.description ?? null,
    priority: task.priority ?? null,
    startDate: task.startDate ?? null,
    dueDate: task.dueDate ?? null,
    position: task.position ?? 0,
    userId: task.userId ?? null,
    assigneeId: task.assigneeId ?? task.userId ?? null,
    assigneeName: task.assigneeName ?? null,
    assigneeImage: task.assigneeImage ?? null,
    labels: task.labels ?? [],
    externalLinks: task.externalLinks ?? [],
  };
}

function CreateTaskModalContent({
  open,
  onClose,
  status,
  projectId,
  instant = false,
  defaultMilestoneId,
  defaultCycleId,
  defaultStartDate,
  defaultDueDate,
}: CreateTaskModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const location = useLocation();
  const { data: workspace } = useActiveWorkspace();
  const { data: workspaceUsers } = useGetActiveWorkspaceUsers(
    workspace?.id || "",
  );
  const { mutateAsync: attachLabel } = useAttachLabelToTask();
  const { mutateAsync: createLabel } = useCreateLabel();
  const { data: workspaceLabels = [] } = useGetLabelsByWorkspace(
    workspace?.id || "",
  );
  const permissions = useWorkspacePermission();
  const canCreateTaskCapability = permissions.canCreateTasks();
  const canAssignTaskCapability = permissions.canAssignTasks?.() ?? true;
  const canCreateLabelCapability = permissions.canCreateLabels();
  const canUpdateLabelCapability = permissions.canUpdateLabels?.() ?? true;
  const canUpdateProjectsCapability =
    permissions.canUpdateProjects?.() ?? false;

  const [title, setTitle] = useState("");
  const titleRef = useAutoGrowTextarea(title);
  const formRef = useRef<HTMLFormElement>(null);
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("no-priority");
  const [assigneeId, setAssigneeId] = useState("");
  const [estimate, setEstimate] = useState<number | null>(null);
  const [customStatus, setCustomStatus] = useState<string | null>(null);
  const [milestoneId, setMilestoneId] = useState(defaultMilestoneId ?? "");
  const [cycleId, setCycleId] = useState(defaultCycleId ?? "");
  const [startDate, setStartDate] = useState<Date | undefined>(
    defaultStartDate,
  );
  const [dueDate, setDueDate] = useState<Date | undefined>(defaultDueDate);
  const [recurrence, setRecurrence] = useState<TaskRecurrence | null>(null);
  const [startDateOpen, setStartDateOpen] = useState(false);
  const [dueDateOpen, setDueDateOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [assigneeOpen, setAssigneeOpen] = useState(false);
  const [createMore, setCreateMore] = useState(false);
  const [labels, setLabels] = useState<CreateTaskLabel[]>([]);
  const [discardConfirmationOpen, setDiscardConfirmationOpen] = useState(false);
  const [preservedProjectId, setPreservedProjectId] = useState("");
  const [labelsOpen, setLabelsOpen] = useState(false);

  const routeProjectId =
    location.pathname.match(/\/project\/([^/]+)/)?.[1] ?? null;
  const explicitProjectId = projectId || routeProjectId || "";
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const { data: workspaceProjects } = useGetProjects({
    workspaceId: workspace?.id || "",
  });
  // Only a project from this workspace's query may receive new content.
  const resolvedProject = workspaceProjects?.find(
    (candidate) => candidate.id === (explicitProjectId || selectedProjectId),
  );
  const resolvedProjectId = resolvedProject?.id ?? "";
  const { data: projectMembers } = useGetProjectMembers({
    workspaceId: workspace?.id || "",
    projectId: resolvedProjectId,
  });
  const workspaceAssigneeOptions = useMemo(
    () =>
      (workspaceUsers?.members ?? []).map((member) => ({
        id: member.userId,
        name: member.user?.name ?? "",
        image: member.user?.image ?? null,
      })),
    [workspaceUsers?.members],
  );
  const projectMembersPending =
    Boolean(resolvedProjectId) && projectMembers === undefined;
  const assigneeUnconfirmed = Boolean(assigneeId) && projectMembersPending;
  const assigneeOptions = useMemo(
    () =>
      resolvedProjectId
        ? (projectMembers ?? []).map((member) => ({
            id: member.id,
            name: member.name,
            image: member.image,
          }))
        : workspaceAssigneeOptions,
    [resolvedProjectId, projectMembers, workspaceAssigneeOptions],
  );
  const selectedUser =
    assigneeOptions.find((option) => option.id === assigneeId) ??
    (projectMembersPending
      ? workspaceAssigneeOptions.find((option) => option.id === assigneeId)
      : undefined);
  const {
    data: projectColumns,
    isError: columnsError,
    isPending: columnsPending,
    refetch: refetchColumns,
    isFetching: columnsFetching,
  } = useGetColumns(open ? resolvedProjectId : "", { refreshOnMount: true });
  const requestedStatus = customStatus ?? status ?? undefined;
  const initialColumn = getInitialTaskColumn(projectColumns, requestedStatus);
  const taskStatus = requestedStatus ?? initialColumn?.slug ?? "planned";
  const canSetRecurrence =
    taskStatus === "planned" ||
    (Boolean(projectColumns) && !initialColumn?.isFinal);
  useEffect(() => {
    if (!canSetRecurrence) setRecurrence(null);
  }, [canSetRecurrence]);
  const awaitingColumns =
    !requestedStatus &&
    Boolean(resolvedProjectId) &&
    (!projectColumns || columnsFetching || columnsError);

  const stagedAssetsRef = useRef<string[]>([]);
  const pendingUploadsRef = useRef(0);
  const activeRef = useRef(true);
  const submittingRef = useRef(false);
  const [isPreparingDraft, setIsPreparingDraft] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editorVersion, setEditorVersion] = useState(0);
  const didSubmitRef = useRef(false);

  const { mutateAsync: createTask } = useCreateTask();

  const { data: rawCustomFields } = useGetCustomFieldsByProject(
    resolvedProjectId,
  ) as { data: CustomFieldDefinition[] | undefined };

  const customFields = useMemo(() => rawCustomFields ?? [], [rawCustomFields]);

  const [customFieldValues, setCustomFieldValues] = useState<
    Record<string, string>
  >({});

  const [showMissingRequired, setShowMissingRequired] = useState(false);
  const missingRequired = findMissingRequiredFields(
    customFields,
    customFieldValues,
  );

  const handleCustomFieldChange = (fieldId: string, value: string) => {
    setCustomFieldValues((prev) => ({
      ...prev,
      [fieldId]: value,
    }));
  };

  useEffect(() => {
    setCustomFieldValues((previousValues) =>
      Object.fromEntries(
        customFields.map((field) => [
          field.id,
          previousValues[field.id] ?? defaultCustomFieldValue(field),
        ]),
      ),
    );
  }, [customFields]);

  const buildDefaultCustomFieldValues = useCallback(() => {
    return customFields.reduce<Record<string, string>>((acc, field) => {
      acc[field.id] = defaultCustomFieldValue(field);
      return acc;
    }, {});
  }, [customFields]);

  const hasCustomFieldChanges = Object.entries(customFieldValues).some(
    ([fieldId, value]) => {
      const field = customFields.find((f) => f.id === fieldId);
      return value !== defaultCustomFieldValue(field);
    },
  );

  const hasActiveStagedAssets = stagedAssetsRef.current.some((id) =>
    description.includes(`/asset/${id}`),
  );

  const hasUnsavedChanges = Boolean(
    title.trim() ||
    description.trim() ||
    priority !== "no-priority" ||
    assigneeId ||
    estimate !== null ||
    customStatus !== null ||
    milestoneId !== (defaultMilestoneId ?? "") ||
    cycleId !== (defaultCycleId ?? "") ||
    startDate?.getTime() !== defaultStartDate?.getTime() ||
    dueDate?.getTime() !== defaultDueDate?.getTime() ||
    recurrence ||
    selectedProjectId !== preservedProjectId ||
    labels.length > 0 ||
    hasActiveStagedAssets ||
    hasCustomFieldChanges,
  );

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  const handleClose = () => {
    activeRef.current = false;

    onClose();
  };

  const closeAndReset = () => {
    setDiscardConfirmationOpen(false);
    handleClose();
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) return;
    if (submittingRef.current) return;

    if (hasUnsavedChanges && !didSubmitRef.current) {
      setDiscardConfirmationOpen(true);
      return;
    }

    closeAndReset();
  };

  const syncTaskIntoProject = useCallback(
    (task: Task) => {
      if (!activeRef.current) return;
      const key = ["tasks", task.projectId];
      const project = queryClient.getQueryData<ProjectWithTasks>(key);
      if (!project) return;

      const updatedProject = produce(project, (draft) => {
        let existingTask:
          | (typeof draft.columns)[number]["tasks"][number]
          | undefined;

        for (const column of draft.columns ?? []) {
          const taskIndex = column.tasks.findIndex(
            (columnTask) => columnTask.id === task.id,
          );

          if (taskIndex !== -1) {
            existingTask = column.tasks[taskIndex];
            column.tasks.splice(taskIndex, 1);
            break;
          }
        }

        const plannedIndex = draft.plannedTasks?.findIndex(
          (plannedTask) => plannedTask.id === task.id,
        );
        if (plannedIndex !== undefined && plannedIndex !== -1) {
          existingTask ??= draft.plannedTasks[plannedIndex];
          draft.plannedTasks.splice(plannedIndex, 1);
        }

        const archivedIndex = draft.archivedTasks?.findIndex(
          (archivedTask) => archivedTask.id === task.id,
        );
        if (archivedIndex !== undefined && archivedIndex !== -1) {
          existingTask ??= draft.archivedTasks[archivedIndex];
          draft.archivedTasks.splice(archivedIndex, 1);
        }

        const matchedMember = workspaceUsers?.members?.find(
          (member) => member.userId === task.userId,
        );
        const normalizedEntry = {
          ...existingTask,
          ...task,
          assigneeId: task.userId,
          assigneeName:
            matchedMember?.user?.name ??
            task.assigneeName ??
            existingTask?.assigneeName ??
            null,
          assigneeImage:
            matchedMember?.user?.image ?? existingTask?.assigneeImage ?? null,
          position: task.position ?? 0,
        };

        if (task.status === "planned") {
          draft.plannedTasks ??= [];
          draft.plannedTasks.push(normalizedEntry);
          return;
        }

        if (task.status === "archived") {
          draft.archivedTasks ??= [];
          draft.archivedTasks.push(normalizedEntry);
          return;
        }

        const targetColumn = draft.columns?.find(
          (column) => column.id === task.status,
        );
        if (!targetColumn) return;

        targetColumn.tasks.push(normalizedEntry);
      });

      queryClient.setQueryData(key, updatedProject);
    },
    [queryClient, workspaceUsers?.members],
  );

  const stageAsset = useCallback(
    async (file: File) => {
      if (!activeRef.current || submittingRef.current || !resolvedProjectId) {
        throw new Error(t("common:modals.createTask.chooseProjectForImages"));
      }
      pendingUploadsRef.current += 1;
      setIsPreparingDraft(true);
      try {
        const asset = await uploadDraftAsset(resolvedProjectId, file);
        if (!activeRef.current)
          throw new Error(t("common:modals.createTask.prepareTaskError"));
        stagedAssetsRef.current.push(asset.id);
        return asset;
      } finally {
        pendingUploadsRef.current -= 1;
        if (activeRef.current)
          setIsPreparingDraft(pendingUploadsRef.current > 0);
      }
    },
    [resolvedProjectId, t],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !activeRef.current ||
      submittingRef.current ||
      pendingUploadsRef.current > 0 ||
      !canCreateTaskCapability ||
      awaitingColumns ||
      !title.trim() ||
      !resolvedProjectId ||
      assigneeUnconfirmed ||
      !workspace?.id
    )
      return;

    if (missingRequired.length > 0) {
      setShowMissingRequired(true);
      e.currentTarget
        .querySelector<HTMLElement>(
          `[data-custom-field="${missingRequired[0].id}"]`,
        )
        ?.focus();
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      let submitStatus = taskStatus;
      if (!requestedStatus) {
        const workflow = await refetchColumns();
        if (!activeRef.current) return;
        if (workflow.isError || !workflow.data)
          throw new Error(t("common:modals.createTask.statusLoadError"));
        submitStatus = getInitialTaskColumn(workflow.data)?.slug ?? "planned";
      }
      const savedTask = normalizeTask(
        await createTask({
          title: title.trim(),
          description: description.trim() || "",
          userId: canAssignTaskCapability ? (selectedUser?.id ?? "") : "",
          priority,
          projectId: resolvedProjectId,
          startDate: startDate ? startDate.toISOString() : undefined,
          dueDate: dueDate ? dueDate.toISOString() : undefined,
          milestoneId: milestoneId || undefined,
          cycleId: cycleId || undefined,
          estimate: estimate ?? undefined,
          recurrence: canSetRecurrence ? (recurrence ?? undefined) : undefined,
          status: submitStatus,
          draftAssetIds: stagedAssetsRef.current.filter((id) =>
            description.includes(`/asset/${id}`),
          ),
          customFields: customFields
            .filter(
              (field) =>
                !isCustomFieldValueEmpty(
                  field.type,
                  customFieldValues[field.id] ?? "",
                ),
            )
            .map((field) => ({
              fieldId: field.id,
              value: customFieldValues[field.id] ?? "",
            })),
        }),
      );

      const attachedLabels: CreateTaskLabel[] = [];
      let failedLabelCount = 0;
      for (const label of labels) {
        try {
          if (label.id && label.taskId === null && canUpdateLabelCapability) {
            const attached = await attachLabel({
              labelId: label.id,
              taskId: savedTask.id,
            });
            attachedLabels.push({
              id: attached?.id ?? label.id,
              name: attached?.name ?? label.name,
              color: attached?.color ?? label.color,
              taskId: savedTask.id,
              workspaceId: attached?.workspaceId ?? workspace.id,
              createdAt: attached?.createdAt ?? label.createdAt,
            });
          } else if (canCreateLabelCapability) {
            const created = await createLabel({
              name: label.name,
              color: label.color,
              taskId: savedTask.id,
              workspaceId: workspace.id,
            });
            attachedLabels.push({
              id: created?.id ?? label.id,
              name: created?.name ?? label.name,
              color: created?.color ?? label.color,
              taskId: savedTask.id,
              workspaceId: created?.workspaceId ?? workspace.id,
              createdAt: created?.createdAt ?? label.createdAt,
            });
          }
        } catch (error) {
          failedLabelCount += 1;
          console.error("Failed to attach label:", error);
        }
      }

      didSubmitRef.current = true;

      const taskWithRelations: Task = {
        ...savedTask,
        milestoneId: savedTask.milestoneId ?? (milestoneId || null),
        cycleId: savedTask.cycleId ?? (cycleId || null),
        estimate: savedTask.estimate ?? estimate,
        labels:
          attachedLabels.length > 0 ? attachedLabels : (savedTask.labels ?? []),
      };

      stagedAssetsRef.current = [];
      if (!activeRef.current) return;
      syncTaskIntoProject(taskWithRelations);
      if (attachedLabels.length > 0) {
        void queryClient.invalidateQueries({
          queryKey: ["tasks", resolvedProjectId],
        });
        void queryClient.invalidateQueries({
          queryKey: ["labels", savedTask.id],
        });
      }
      if (failedLabelCount > 0) {
        toast.warning(t("common:modals.createTask.labelAttachPartialError"));
      } else {
        toast.success(t("common:modals.createTask.successCreated"), {
          icon: SquarePlusIcon,
        });
      }

      if (createMore) {
        setTitle("");
        setDescription("");
        setPriority("no-priority");
        setAssigneeId("");
        setEstimate(null);
        setCustomStatus(null);
        setMilestoneId(defaultMilestoneId ?? "");
        setCycleId(defaultCycleId ?? "");
        setStartDate(defaultStartDate);
        setDueDate(defaultDueDate);
        setRecurrence(null);
        setLabels([]);
        setPreservedProjectId(selectedProjectId);
        stagedAssetsRef.current = [];
        setEditorVersion((version) => version + 1);
        didSubmitRef.current = false;

        setCustomFieldValues(buildDefaultCustomFieldValues());
        setShowMissingRequired(false);
        requestAnimationFrame(() => titleRef.current?.focus());
      } else {
        closeAndReset();
      }
    } catch (error) {
      didSubmitRef.current = false;
      if (!activeRef.current) {
        return;
      }
      toast.error(
        error instanceof Error
          ? error.message
          : t("common:modals.createTask.createError"),
      );
    } finally {
      submittingRef.current = false;
      if (activeRef.current) setIsSubmitting(false);
    }
  };

  const anyPopoverOpen =
    projectOpen ||
    startDateOpen ||
    dueDateOpen ||
    priorityOpen ||
    assigneeOpen ||
    labelsOpen;

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!open || discardConfirmationOpen || anyPopoverOpen) return;

      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (title.trim() && resolvedProjectId && workspace?.id) {
          formRef.current?.requestSubmit();
        }
      }
    },
    [
      open,
      discardConfirmationOpen,
      anyPopoverOpen,
      title,
      resolvedProjectId,
      workspace?.id,
    ],
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  const removeLabel = (labelName: string) => {
    setLabels(labels.filter((l) => l.name !== labelName));
  };

  // Defense-in-depth: if the user lacks task-create permission, don't render
  // the modal even if a stale trigger somehow opens it (e.g., keyboard
  // shortcut after the capability has changed).
  if (!canCreateTaskCapability) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="kaneo-create-task-modal max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        showCloseButton={false}
        instant={instant}
      >
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="sr-only">
            {t("common:modals.createTask.title")}
          </DialogTitle>
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="text-muted-foreground font-semibold tracking-wider text-sm">
                {resolvedProject?.slug?.toUpperCase() ||
                  t("common:modals.createTask.breadcrumbTask")}
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="text-foreground font-medium text-sm">
                {t("common:modals.createTask.title")}
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <DialogDescription className="sr-only">
            {t("common:modals.createTask.description")}
          </DialogDescription>
        </DialogHeader>

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 min-h-0"
        >
          <div className="flex-1 min-h-0 overflow-y-auto space-y-6 px-6 pb-4">
            <textarea
              ref={titleRef}
              rows={1}
              value={title}
              onChange={(e) => setTitle(stripLineBreaks(e.target.value))}
              onKeyDown={(e) => {
                // Single-line title: Enter submits like the input it replaced.
                if (
                  e.key === "Enter" &&
                  !e.metaKey &&
                  !e.ctrlKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  if (title.trim()) {
                    e.currentTarget.form?.requestSubmit();
                  }
                }
              }}
              autoFocus
              placeholder={t("common:modals.createTask.taskTitlePlaceholder")}
              aria-label={t("common:modals.createTask.taskTitlePlaceholder")}
              className="block w-full resize-none overflow-hidden border-0 bg-transparent px-0 py-3 font-semibold text-2xl text-foreground leading-tight tracking-tight outline-none placeholder:text-muted-foreground"
            />

            <div className="min-h-[200px]">
              <TaskDescriptionEditor
                key={editorVersion}
                value={description}
                onChange={setDescription}
                placeholder={t(
                  "common:modals.createTask.descriptionPlaceholder",
                )}
                projectId={resolvedProjectId || undefined}
                uploadAsset={stageAsset}
              />
            </div>

            {labels.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {labels.map((label) => (
                  <button
                    key={label.name}
                    type="button"
                    onClick={() => removeLabel(label.name)}
                    aria-label={t("common:modals.createTask.removeLabel", {
                      name: label.name,
                    })}
                    className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Badge
                      color={label.color}
                      variant="outline"
                      className="flex cursor-pointer items-center gap-1.5 px-2.5 py-0.5 transition-colors hover:bg-accent/50"
                    >
                      <span
                        className="inline-block h-2 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: resolveLabelColor(label.color),
                        }}
                      />
                      <span className="max-w-40 truncate">{label.name}</span>
                      <X
                        aria-hidden="true"
                        className="size-3 text-muted-foreground"
                      />
                    </Badge>
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 py-2">
              {!explicitProjectId && (
                <CreateTaskProjectPicker
                  open={projectOpen}
                  onOpenChange={setProjectOpen}
                  projects={workspaceProjects}
                  selectedProject={resolvedProject}
                  disabled={
                    isPreparingDraft || hasActiveStagedAssets || isSubmitting
                  }
                  lockedByAssets={hasActiveStagedAssets}
                  onSelect={(nextProjectId) => {
                    if (
                      pendingUploadsRef.current === 0 &&
                      !hasActiveStagedAssets &&
                      !submittingRef.current
                    ) {
                      setSelectedProjectId(nextProjectId);
                      setAssigneeId("");
                      setCustomStatus(null);
                      setMilestoneId("");
                      setCycleId("");
                      setShowMissingRequired(false);
                      setProjectOpen(false);
                    }
                  }}
                />
              )}

              <CreateTaskStatusPicker
                projectId={resolvedProjectId}
                columns={projectColumns}
                isPending={columnsPending}
                isError={columnsError}
                value={taskStatus}
                onChange={setCustomStatus}
              />

              <Popover open={startDateOpen} onOpenChange={setStartDateOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      propertyChipClass,
                      startDate && "bg-accent/30 text-foreground",
                    )}
                  >
                    <CalendarIcon className="size-3.5 shrink-0" />
                    <span>
                      {startDate
                        ? formatDateMedium(startDate)
                        : t("common:modals.createTask.startDate")}
                    </span>
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-65 p-0" align="start">
                  <DatePickerMenu
                    label={t("common:modals.createTask.startDate")}
                    placeholder={t("tasks:datePicker.startDatePlaceholder")}
                    clearLabel={t("common:modals.createTask.clearStartDate")}
                    value={startDate ?? null}
                    onChange={(date) => {
                      setStartDate(date ?? undefined);
                      setStartDateOpen(false);
                    }}
                    bounds={dueDate ? { after: dueDate } : undefined}
                    formatLimit={(date) => t("tasks:due.fullDate", { date })}
                  />
                </PopoverContent>
              </Popover>

              <CreateTaskPriorityPicker
                open={priorityOpen}
                onOpenChange={setPriorityOpen}
                value={priority}
                onChange={setPriority}
              />

              {canAssignTaskCapability && (
                <CreateTaskAssigneePicker
                  open={assigneeOpen}
                  onOpenChange={setAssigneeOpen}
                  options={assigneeOptions}
                  selectedUser={selectedUser}
                  onChange={setAssigneeId}
                />
              )}

              <Popover open={dueDateOpen} onOpenChange={setDueDateOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      propertyChipClass,
                      (dueDate || recurrence) && "bg-accent/30 text-foreground",
                    )}
                  >
                    <CalendarIcon className="size-3.5 shrink-0" />
                    <span>
                      {dueDate
                        ? formatDateMedium(dueDate)
                        : t("common:modals.createTask.dueDate")}
                    </span>
                    <TaskRecurrenceBadge task={{ recurrence }} asText />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-65 p-0" align="start">
                  <TaskDueDatePicker
                    label={t("common:modals.createTask.dueDate")}
                    clearLabel={t("tasks:popover.dueDate.clear")}
                    dueDate={dueDate ?? null}
                    startDate={startDate}
                    recurrence={recurrence}
                    onDateChange={(date) => {
                      setDueDate(date ?? undefined);
                      // Keep a repeating task's picker open to show its upcoming dates.
                      if (!recurrence || !date) setDueDateOpen(false);
                    }}
                    onRecurrenceChange={setRecurrence}
                    canSetRecurrence={canSetRecurrence}
                  />
                </PopoverContent>
              </Popover>

              <CreateTaskEstimatePicker
                value={estimate}
                onChange={setEstimate}
              />

              <CreateTaskMilestonePicker
                projectId={resolvedProjectId}
                value={milestoneId}
                onChange={setMilestoneId}
                canManageMilestones={canUpdateProjectsCapability}
              />

              <CreateTaskCyclePicker
                projectId={resolvedProjectId}
                value={cycleId}
                onChange={setCycleId}
              />

              {(canUpdateLabelCapability || canCreateLabelCapability) && (
                <CreateTaskLabelsPicker
                  open={labelsOpen}
                  onOpenChange={setLabelsOpen}
                  labels={labels}
                  onChange={setLabels}
                  workspaceLabels={workspaceLabels}
                  workspaceId={workspace?.id}
                  canCreateLabel={canCreateLabelCapability}
                  onCreateLabel={createLabel}
                />
              )}
              {customFields.length > 0 && (
                <div className="flex w-full flex-wrap items-center gap-2">
                  {customFields.map((field) => (
                    <CustomFieldChip
                      key={field.id}
                      field={field}
                      value={customFieldValues[field.id] ?? ""}
                      onChange={(value) =>
                        handleCustomFieldChange(field.id, value)
                      }
                      invalid={
                        showMissingRequired &&
                        missingRequired.some(({ id }) => id === field.id)
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {awaitingColumns && columnsError && (
            <div
              role="alert"
              className="flex items-center gap-2 px-6 py-2 text-sm text-muted-foreground"
            >
              {t("common:modals.createTask.statusLoadError")}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void refetchColumns()}
              >
                {t("common:error.tryAgain")}
              </Button>
            </div>
          )}
          <DialogFooter className="flex-shrink-0 border-t border-border bg-background px-6 py-4 sm:items-center">
            <div className="flex items-center gap-3 sm:mr-auto">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
                <Checkbox
                  checked={createMore}
                  onCheckedChange={(checked) => setCreateMore(Boolean(checked))}
                />
                {t("common:modals.createTask.createMore")}
              </label>
            </div>

            {showMissingRequired && missingRequired.length > 0 && (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-destructive-foreground text-xs"
              >
                <CircleAlert aria-hidden="true" className="size-3.5" />
                {t("tasks:customFields.missingRequired", {
                  count: missingRequired.length,
                })}
              </p>
            )}
            <Button
              type="button"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
              variant="outline"
              size="sm"
              className="border-border text-foreground hover:bg-accent"
            >
              {t("common:actions.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={
                !title.trim() ||
                !resolvedProjectId ||
                assigneeUnconfirmed ||
                isSubmitting ||
                awaitingColumns ||
                isPreparingDraft
              }
              aria-busy={isPreparingDraft || isSubmitting}
              size="sm"
              className="disabled:opacity-50"
            >
              {isPreparingDraft
                ? t("activity:comment.editor.uploadingFile")
                : isSubmitting
                  ? t("common:modals.createTask.creating")
                  : t("common:modals.createTask.createButton")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>

      <AlertDialog
        open={discardConfirmationOpen}
        onOpenChange={setDiscardConfirmationOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("common:modals.createTask.discardTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("common:modals.createTask.discardDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose
              render={<Button type="button" variant="outline" size="sm" />}
            >
              {t("common:actions.cancel")}
            </AlertDialogClose>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={closeAndReset}
            >
              {t("common:modals.createTask.discardButton")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}

function CreateTaskModal(props: CreateTaskModalProps) {
  const { data: workspace } = useActiveWorkspace();
  const location = useLocation();
  const routeWorkspaceId = useParams({
    strict: false,
    select: (params) =>
      "workspaceId" in params && typeof params.workspaceId === "string"
        ? params.workspaceId
        : undefined,
  });
  // useActiveWorkspace may temporarily fall back to the previous organization
  // while the new route's organization list is loading.
  if (!props.open || (routeWorkspaceId && routeWorkspaceId !== workspace?.id))
    return null;

  // Closing or navigating ends the whole editing session, including pending
  // upload drafts, instead of carrying confidential fields into a new context.
  return (
    <CreateTaskModalContent
      key={JSON.stringify([
        workspace?.id,
        location.pathname,
        props.projectId,
        props.defaultMilestoneId,
        props.defaultCycleId,
        props.defaultStartDate?.getTime(),
        props.defaultDueDate?.getTime(),
      ])}
      {...props}
    />
  );
}

export default CreateTaskModal;

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  addMonths,
  differenceInCalendarDays,
  isSameDay,
  startOfDay,
  startOfMonth,
  subMonths,
} from "date-fns";
import { FilterX } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import CalendarToolbar from "@/components/calendar/calendar-toolbar";
import {
  type DayModalTask,
  DayTasksModal,
} from "@/components/calendar/day-tasks-modal";
import MonthAgenda from "@/components/calendar/month-agenda";
import MonthGrid from "@/components/calendar/month-grid";
import { buildMonthWeeks } from "@/components/calendar/month-grid-model";
import { moveCalendarTask } from "@/components/calendar/move-calendar-task";
import ProjectLayout from "@/components/common/project-layout";
import PageTitle from "@/components/page-title";
import { DisplaySection } from "@/components/project/display/display-section";
import { WeekStartControl } from "@/components/project/display/week-start-control";
import { ActiveFiltersBar } from "@/components/project/task-filters/active-filters-bar";
import { ProjectToolbar } from "@/components/project/toolbar/project-toolbar";
import { TaskCount } from "@/components/project/toolbar/task-count";
import { useProjectTaskView } from "@/components/project/toolbar/use-project-task-view";
import { LayoutSwitch } from "@/components/project/views/layout-switch";
import CreateTaskModal from "@/components/shared/modals/create-task-modal";
import TaskDetailsSheet from "@/components/task/task-details-sheet";
import { Button } from "@/components/ui/button";
import { useUpdateTask } from "@/hooks/mutations/task/use-update-task";
import useGetProjectTaskRelations from "@/hooks/queries/task-relation/use-get-project-task-relations";
import { useGetTasks } from "@/hooks/queries/task/use-get-tasks";
import { useIsMobile } from "@/hooks/use-mobile";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { toCalendarTasks } from "@/lib/calendar-tasks";
import { toast } from "@/lib/toast";
import { useUserPreferencesStore } from "@/store/user-preferences";

type CalendarSearchParams = {
  taskId?: string;
};

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/project/$projectId/calendar",
)({
  component: RouteComponent,
  validateSearch: (search: Record<string, unknown>): CalendarSearchParams => ({
    taskId: typeof search.taskId === "string" ? search.taskId : undefined,
  }),
});

const NO_RELATIONS = [] as const;

function RouteComponent() {
  const { t } = useTranslation();
  const { projectId, workspaceId } = Route.useParams();
  const { taskId } = Route.useSearch();
  const navigate = useNavigate();
  const {
    data: project,
    isLoading,
    isError,
    fetchStatus,
  } = useGetTasks(projectId);
  const {
    data: relationData,
    isLoading: relationsLoading,
    isError: relationsError,
  } = useGetProjectTaskRelations(projectId);
  const relations = relationsError
    ? NO_RELATIONS
    : (relationData ?? NO_RELATIONS);
  const weekStartsOn = useUserPreferencesStore((state) => state.weekStartsOn);
  const isMobile = useIsMobile();
  const { mutateAsync: updateTask, isPending } = useUpdateTask();
  const permissions = useWorkspacePermission();
  const canCreateTask = permissions.canCreateTasks?.() ?? false;
  const canMoveTask =
    permissions.workspace?.id === workspaceId &&
    permissions.canUpdateTasks() &&
    !relationsError &&
    !isPending &&
    fetchStatus === "idle";

  const view = useProjectTaskView({
    project,
    projectId,
    workspaceId,
    scope: "schedule",
  });
  const [visibleMonth, setVisibleMonth] = useState(() =>
    startOfMonth(new Date()),
  );
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [createForDay, setCreateForDay] = useState<Date | null>(null);

  const allScheduledTasks = useMemo(
    () => toCalendarTasks(project, relations),
    [project, relations],
  );
  const scheduledTasks = useMemo(
    () => toCalendarTasks(project, relations, view.filters.filteredProject),
    [project, view.filters.filteredProject, relations],
  );

  const finalSlugs = useMemo(
    () =>
      new Set(
        (project?.columns ?? [])
          .filter((col) => col.isFinal)
          .flatMap((col) => [col.slug, col.id]),
      ),
    [project?.columns],
  );

  const selectedDayTasks = useMemo<DayModalTask[]>(() => {
    if (!selectedDay) return [];
    const target = startOfDay(selectedDay);
    return scheduledTasks.filter((task) => {
      const start = startOfDay(task.scheduleStart);
      const end = startOfDay(task.scheduleEnd);
      return (
        isSameDay(target, start) ||
        isSameDay(target, end) ||
        (differenceInCalendarDays(target, start) >= 0 &&
          differenceInCalendarDays(end, target) >= 0)
      );
    });
  }, [selectedDay, scheduledTasks]);

  const handleMoveTask = useCallback(
    async (movedTaskId: string, grabbedDay: Date, targetDay: Date) => {
      if (!canMoveTask) return;
      const task = scheduledTasks.find((item) => item.id === movedTaskId);
      if (!task || task.hasSubtasks) return;
      const changes = moveCalendarTask(task, grabbedDay, targetDay);
      if (!changes) return;

      try {
        await updateTask({ taskId: movedTaskId, changes });
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : t("tasks:gantt.updateDatesError"),
        );
      }
    },
    [canMoveTask, scheduledTasks, updateTask, t],
  );

  const weeks = useMemo(
    () => buildMonthWeeks(visibleMonth, weekStartsOn),
    [visibleMonth, weekStartsOn],
  );

  const handlePreviousMonth = useCallback(() => {
    setVisibleMonth((current) => subMonths(current, 1));
  }, []);

  const handleNextMonth = useCallback(() => {
    setVisibleMonth((current) => addMonths(current, 1));
  }, []);

  const handleToday = useCallback(() => {
    setVisibleMonth(startOfMonth(new Date()));
  }, []);

  const handleSelectDay = useCallback((day: Date) => {
    setSelectedDay(day);
    setVisibleMonth((current) =>
      current.getFullYear() === day.getFullYear() &&
      current.getMonth() === day.getMonth()
        ? current
        : startOfMonth(day),
    );
  }, []);

  const handleOpenTask = useCallback(
    (nextTaskId: string) => {
      navigate({ to: ".", search: { taskId: nextTaskId }, replace: true });
    },
    [navigate],
  );

  const handleCloseTaskSheet = useCallback(() => {
    navigate({ to: ".", search: {}, replace: true });
  }, [navigate]);

  const clearAllFilters = useCallback(() => {
    view.filters.clearFilters();
    if (view.search) view.setSearch("");
  }, [view]);

  return (
    <ProjectLayout
      projectId={projectId}
      workspaceId={workspaceId}
      activeView="calendar"
      toolbar={
        <ProjectToolbar
          view={view}
          display={
            <>
              <DisplaySection>
                <LayoutSwitch
                  workspaceId={workspaceId}
                  projectId={projectId}
                  currentRoute="calendar"
                  currentView="calendar"
                />
              </DisplaySection>
              <DisplaySection>
                <WeekStartControl />
              </DisplaySection>
            </>
          }
        />
      }
      summary={
        <TaskCount
          shown={scheduledTasks.length}
          total={allScheduledTasks.length}
        />
      }
      filterBar={
        <ActiveFiltersBar
          subjects={view.subjects}
          searchQuery={view.search}
          onClearSearch={() => view.setSearch("")}
          onClear={clearAllFilters}
          customFieldValues={view.filters.customFieldValues}
        />
      }
    >
      <PageTitle
        title={
          project
            ? t("tasks:calendar.pageTitle", { name: project.name })
            : undefined
        }
      />
      <div className="flex h-full min-h-0 flex-col bg-background">
        <CalendarToolbar
          visibleMonth={visibleMonth}
          onPreviousMonth={handlePreviousMonth}
          onNextMonth={handleNextMonth}
          onToday={handleToday}
        />

        {isLoading || relationsLoading ? (
          <div className="border-b border-border/80 px-4 py-3 text-center">
            <p className="text-sm text-muted-foreground">
              {t("common:empty.loading")}
            </p>
          </div>
        ) : isError ? (
          <div className="border-b border-border/80 px-4 py-3 text-center">
            <p className="text-sm font-semibold text-destructive">
              {t("tasks:calendar.loadError")}
            </p>
          </div>
        ) : allScheduledTasks.length === 0 ? (
          <div className="border-b border-border/80 px-4 py-3 text-center">
            <p className="text-sm font-semibold text-foreground">
              {t("tasks:calendar.noTasks")}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {t("tasks:calendar.noTasksSubtitle")}
            </p>
          </div>
        ) : scheduledTasks.length === 0 ? (
          <div className="flex flex-wrap items-center justify-center gap-3 border-b border-border/80 px-4 py-2.5 text-center">
            <p className="text-sm text-muted-foreground">
              {t("tasks:filterBar.noMatches")}
            </p>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={clearAllFilters}
              className="gap-1.5"
            >
              <FilterX className="size-3.5" />
              {t("tasks:filterMenu.showAllNoFilters")}
            </Button>
          </div>
        ) : null}

        {!isLoading &&
          !relationsLoading &&
          !isError &&
          (isMobile ? (
            scheduledTasks.length > 0 && (
              <MonthAgenda
                tasks={scheduledTasks}
                visibleMonth={visibleMonth}
                finalSlugs={finalSlugs}
                projectSlug={project?.slug}
                onSelectDay={handleSelectDay}
                onOpenTask={handleOpenTask}
              />
            )
          ) : (
            <MonthGrid
              weeks={weeks}
              tasks={scheduledTasks}
              visibleMonth={visibleMonth}
              selectedDay={selectedDay}
              finalSlugs={finalSlugs}
              projectSlug={project?.slug}
              onSelectDay={handleSelectDay}
              onOpenTask={handleOpenTask}
              onMoveTask={canMoveTask ? handleMoveTask : undefined}
            />
          ))}

        <DayTasksModal
          day={selectedDay}
          tasks={selectedDayTasks}
          projectId={projectId}
          projectSlug={project?.slug}
          columns={project?.columns}
          canCreateTask={canCreateTask}
          onClose={() => setSelectedDay(null)}
          onSelectDay={handleSelectDay}
          onOpenTask={handleOpenTask}
          onCreateTask={(day) => {
            setSelectedDay(null);
            setCreateForDay(day);
          }}
        />

        {createForDay !== null && (
          <CreateTaskModal
            open
            projectId={projectId}
            defaultStartDate={createForDay}
            defaultDueDate={createForDay}
            onClose={() => setCreateForDay(null)}
          />
        )}

        <TaskDetailsSheet
          taskId={taskId}
          projectId={projectId}
          workspaceId={workspaceId}
          onClose={handleCloseTaskSheet}
        />
      </div>
    </ProjectLayout>
  );
}

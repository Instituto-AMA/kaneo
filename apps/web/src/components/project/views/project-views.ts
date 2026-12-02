import type { LucideIcon } from "lucide-react";
import {
  CalendarDays,
  IterationCw,
  Milestone,
  Rows3,
  SquareKanban,
  SquircleDashed,
} from "lucide-react";
import {
  isPluginLayoutId,
  type PluginLayoutId,
} from "@/lib/plugins/plugin-layout-id";
import type { TaskLayout } from "@/store/user-preferences";

export type ProjectView =
  | "board"
  | "list"
  | "backlog"
  | "cycles"
  | "milestones"
  | "calendar"
  | PluginLayoutId;

export type ProjectRoute =
  | "board"
  | "backlog"
  | "cycles"
  | "milestones"
  | "calendar"
  | PluginLayoutId;
export type BoardLayout = "board" | "list";

export const PROJECT_ROUTE_PATHS = {
  board: "/dashboard/workspace/$workspaceId/project/$projectId/board",
  backlog: "/dashboard/workspace/$workspaceId/project/$projectId/backlog",
  cycles: "/dashboard/workspace/$workspaceId/project/$projectId/cycles",
  milestones: "/dashboard/workspace/$workspaceId/project/$projectId/milestones",
  calendar: "/dashboard/workspace/$workspaceId/project/$projectId/calendar",
} as const;

export const PLUGIN_VIEW_PATH =
  "/dashboard/workspace/$workspaceId/project/$projectId/plugin/$pluginId/$viewId";

export const PROJECT_VIEWS: ReadonlyArray<{
  id: ProjectView;
  labelKey: string;
  icon: LucideIcon;
}> = [
  {
    id: "board",
    labelKey: "tasks:view.board",
    icon: SquareKanban,
  },
  {
    id: "list",
    labelKey: "tasks:view.list",
    icon: Rows3,
  },
  {
    id: "backlog",
    labelKey: "tasks:view.backlog",
    icon: SquircleDashed,
  },
  {
    id: "cycles",
    labelKey: "tasks:view.cycles",
    icon: IterationCw,
  },
  {
    id: "milestones",
    labelKey: "tasks:view.milestones",
    icon: Milestone,
  },
  {
    id: "calendar",
    labelKey: "tasks:calendar.title",
    icon: CalendarDays,
  },
];

export function routeForView(view: ProjectView): ProjectRoute {
  return view === "list" ? "board" : view;
}

export function resolveProjectView(
  route: ProjectRoute,
  viewMode: "board" | "list",
): ProjectView {
  return route === "board" ? viewMode : route;
}

export function parseTaskLayout(value: unknown): TaskLayout | undefined {
  if (
    value === "board" ||
    value === "list" ||
    value === "calendar" ||
    isPluginLayoutId(value)
  ) {
    return value;
  }
}

export function parseBoardLayout(value: unknown): BoardLayout | undefined {
  return value === "board" || value === "list" ? value : undefined;
}

// Backlog, cycles and milestones are scopes of their own, not layouts of the task list.
export const TASK_LAYOUTS = PROJECT_VIEWS.filter(
  (view) =>
    view.id !== "backlog" && view.id !== "cycles" && view.id !== "milestones",
);

export function isScopeView(
  view: ProjectView,
): view is "backlog" | "cycles" | "milestones" {
  return view === "backlog" || view === "cycles" || view === "milestones";
}

export function tasksViewFor(
  taskLayout: TaskLayout,
  viewMode: "board" | "list",
  pluginLayouts: readonly PluginLayoutId[],
): ProjectView {
  if (taskLayout === "calendar") return taskLayout;
  if (isPluginLayoutId(taskLayout) && pluginLayouts.includes(taskLayout)) {
    return taskLayout;
  }
  return viewMode;
}

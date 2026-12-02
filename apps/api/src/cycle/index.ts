import {
  apiRouter,
  createRoute,
  errorResponse,
  jsonResponse,
} from "../openapi";
import { requireWorkspacePermission } from "../utils/require-workspace-permission";
import { workspaceAccess } from "../utils/workspace-access-middleware";
import {
  getCycleSettings,
  updateCycleSettings,
} from "./controllers/cycle-settings";
import getCycleReport from "./controllers/get-cycle-report";
import getProjectCycles from "./controllers/get-project-cycles";
import getWorkspaceInsights from "./controllers/get-workspace-insights";
import updateCycle from "./controllers/update-cycle";
import {
  cycleReportSchema,
  cycleSettingsSchema,
  cycleWithProgressSchema,
  projectCyclesResponseSchema,
  workspaceInsightsSchema,
} from "./response";
import {
  cycleIdParam,
  projectIdParam,
  updateCycleBody,
  updateCycleSettingsBody,
  workspaceIdParam,
  workspaceInsightsQuery,
} from "./schema";

const getProjectCyclesRoute = createRoute({
  method: "get",
  operationId: "getProjectCycles",
  path: "/project/{projectId}",
  tags: ["Cycles"],
  summary: "List project cycles",
  description:
    "List a project's cycles (current, upcoming and closed) with their progress and cycle settings. Automatically closes expired cycles and schedules missing upcoming ones.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ project: ["read"] }),
  ] as const,
  request: { params: projectIdParam },
  responses: {
    200: jsonResponse(
      "Project cycles and settings",
      projectCyclesResponseSchema,
    ),
    403: errorResponse("No access to the project, or missing read permission"),
    404: errorResponse("Project not found"),
  },
});

const getCycleSettingsRoute = createRoute({
  method: "get",
  operationId: "getCycleSettings",
  path: "/project/{projectId}/settings",
  tags: ["Cycles"],
  summary: "Get project cycle settings",
  description:
    "Read the cycle cadence, start weekday, upcoming queue size and time zone of a project.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ project: ["read"] }),
  ] as const,
  request: { params: projectIdParam },
  responses: {
    200: jsonResponse("Project cycle settings", cycleSettingsSchema),
    403: errorResponse("No access to the project, or missing read permission"),
    404: errorResponse("Project not found"),
  },
});

const updateCycleSettingsRoute = createRoute({
  method: "put",
  operationId: "updateCycleSettings",
  path: "/project/{projectId}/settings",
  tags: ["Cycles"],
  summary: "Update project cycle settings",
  description:
    "Enable or disable cycles, or change cadence, start weekday, upcoming count or time zone. Future unstarted cycles are rescheduled in sequence.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ project: ["update"] }),
  ] as const,
  request: {
    params: projectIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: updateCycleSettingsBody } },
    },
  },
  responses: {
    200: jsonResponse("Updated project cycle settings", cycleSettingsSchema),
    400: errorResponse("Invalid settings"),
    403: errorResponse(
      "No access to the project, or missing project:update permission",
    ),
    404: errorResponse("Project not found"),
  },
});

const getWorkspaceInsightsRoute = createRoute({
  method: "get",
  operationId: "getWorkspaceInsights",
  path: "/workspace/{workspaceId}/insights",
  tags: ["Cycles"],
  summary: "Get workspace cycle insights",
  description:
    "Aggregate cycle velocity, completion rate, carry-over rate, scope change and per-person delivery across accessible projects in a workspace.",
  middleware: [
    workspaceAccess.fromParam("workspaceId"),
    requireWorkspacePermission({ project: ["read"] }),
  ] as const,
  request: {
    params: workspaceIdParam,
    query: workspaceInsightsQuery,
  },
  responses: {
    200: jsonResponse("Workspace cycle insights", workspaceInsightsSchema),
    400: errorResponse("Invalid query parameters"),
    403: errorResponse(
      "No access to the workspace, or missing read permission",
    ),
    404: errorResponse("Workspace not found"),
  },
});

const getCycleReportRoute = createRoute({
  method: "get",
  operationId: "getCycleReport",
  path: "/{id}/report",
  tags: ["Cycles"],
  summary: "Get cycle report",
  description:
    "Get the summary, daily burn-up series, breakdowns by assignee, priority, milestone and label, and carried-over tasks of a cycle. Closed cycles read frozen outcomes from cycle_task_outcome.",
  middleware: [
    workspaceAccess.fromCycle("id"),
    requireWorkspacePermission({ project: ["read"] }),
  ] as const,
  request: { params: cycleIdParam },
  responses: {
    200: jsonResponse("Cycle report", cycleReportSchema),
    403: errorResponse("No access to the project, or missing read permission"),
    404: errorResponse("Cycle not found"),
  },
});

const updateCycleRoute = createRoute({
  method: "put",
  operationId: "updateCycle",
  path: "/{id}",
  tags: ["Cycles"],
  summary: "Update cycle",
  description:
    "Update a cycle's name, description, manual dates (re-adjusting following open cycles), or off/recess mode.",
  middleware: [
    workspaceAccess.fromCycle("id"),
    requireWorkspacePermission({ project: ["update"] }),
  ] as const,
  request: {
    params: cycleIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: updateCycleBody } },
    },
  },
  responses: {
    200: jsonResponse("Updated cycle", cycleWithProgressSchema),
    400: errorResponse("Invalid body"),
    403: errorResponse(
      "No access to the project, or missing project:update permission",
    ),
    404: errorResponse("Cycle not found"),
  },
});

const cycle = apiRouter()
  .openapi(getProjectCyclesRoute, async (c) =>
    c.json(await getProjectCycles(c.req.valid("param").projectId), 200),
  )
  .openapi(getCycleSettingsRoute, async (c) =>
    c.json(await getCycleSettings(c.req.valid("param").projectId), 200),
  )
  .openapi(updateCycleSettingsRoute, async (c) =>
    c.json(
      await updateCycleSettings(
        c.req.valid("param").projectId,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(getWorkspaceInsightsRoute, async (c) =>
    c.json(
      await getWorkspaceInsights(
        c.req.valid("param").workspaceId,
        c.get("userId"),
        c.req.valid("query"),
      ),
      200,
    ),
  )
  .openapi(getCycleReportRoute, async (c) =>
    c.json(await getCycleReport(c.req.valid("param").id), 200),
  )
  .openapi(updateCycleRoute, async (c) =>
    c.json(
      await updateCycle(c.req.valid("param").id, c.req.valid("json")),
      200,
    ),
  );

export default cycle;

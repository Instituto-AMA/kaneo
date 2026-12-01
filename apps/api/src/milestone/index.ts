import {
  apiRouter,
  createRoute,
  errorResponse,
  jsonResponse,
} from "../openapi";
import { requireWorkspacePermission } from "../utils/require-workspace-permission";
import { workspaceAccess } from "../utils/workspace-access-middleware";
import createMilestone from "./controllers/create-milestone";
import deleteMilestone from "./controllers/delete-milestone";
import getMilestones from "./controllers/get-milestones";
import getWorkspaceRoadmap from "./controllers/get-workspace-roadmap";
import reorderMilestones from "./controllers/reorder-milestones";
import updateMilestone from "./controllers/update-milestone";
import {
  milestoneDetailSchema,
  milestoneListSchema,
  milestoneSchema,
  reorderMilestonesResponseSchema,
  roadmapSchema,
} from "./response";
import {
  createMilestoneBody,
  milestoneIdParam,
  projectIdParam,
  reorderMilestonesBody,
  updateMilestoneBody,
  workspaceIdParam,
} from "./schema";

const getProjectMilestonesRoute = createRoute({
  method: "get",
  operationId: "getProjectMilestones",
  path: "/project/{projectId}",
  tags: ["Milestones"],
  summary: "Get project milestones",
  description:
    "Get all milestones of a project, ordered by position, with their task progress.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ project: ["read"] }),
  ] as const,
  request: { params: projectIdParam },
  responses: {
    200: jsonResponse("List of milestones", milestoneListSchema),
    403: errorResponse("No access to the project, or missing read permission"),
    404: errorResponse("Project not found"),
  },
});

const createMilestoneRoute = createRoute({
  method: "post",
  operationId: "createMilestone",
  path: "/project/{projectId}",
  tags: ["Milestones"],
  summary: "Create milestone",
  description:
    "Create a milestone for a project. The milestone is appended to the project's list.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ project: ["update"] }),
  ] as const,
  request: {
    params: projectIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: createMilestoneBody } },
    },
  },
  responses: {
    200: jsonResponse("The created milestone", milestoneDetailSchema),
    400: errorResponse(
      "Invalid body, the start date is after the target date, or a blocking milestone is outside the project or would form a loop",
    ),
    403: errorResponse(
      "No access to the project, or missing project:update permission",
    ),
    404: errorResponse("Project not found"),
  },
});

const reorderMilestonesRoute = createRoute({
  method: "put",
  operationId: "reorderMilestones",
  path: "/project/{projectId}/reorder",
  tags: ["Milestones"],
  summary: "Reorder milestones",
  description: "Set new positions for a project's milestones.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ project: ["update"] }),
  ] as const,
  request: {
    params: projectIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: reorderMilestonesBody } },
    },
  },
  responses: {
    200: jsonResponse(
      "The reordered milestones",
      reorderMilestonesResponseSchema,
    ),
    400: errorResponse("A milestone does not belong to this project"),
    403: errorResponse(
      "No access to the project, or missing project:update permission",
    ),
    404: errorResponse("Project not found"),
  },
});

const getWorkspaceRoadmapRoute = createRoute({
  method: "get",
  operationId: "getWorkspaceRoadmap",
  path: "/workspace/{workspaceId}/roadmap",
  tags: ["Milestones"],
  summary: "Get workspace roadmap",
  description:
    "Get the milestones of every project in a workspace, grouped by project, with their task progress.",
  middleware: [
    workspaceAccess.fromParam("workspaceId"),
    requireWorkspacePermission({ project: ["read"] }),
  ] as const,
  request: { params: workspaceIdParam },
  responses: {
    200: jsonResponse("The workspace roadmap", roadmapSchema),
    403: errorResponse(
      "No access to the workspace, or missing read permission",
    ),
    404: errorResponse("Workspace not found"),
  },
});

const updateMilestoneRoute = createRoute({
  method: "put",
  operationId: "updateMilestone",
  path: "/{id}",
  tags: ["Milestones"],
  summary: "Update milestone",
  description:
    "Update a milestone's name, description, start date or target date. Only the fields sent change. The start date can't be after the target date.",
  middleware: [
    workspaceAccess.fromMilestone("id"),
    requireWorkspacePermission({ project: ["update"] }),
  ] as const,
  request: {
    params: milestoneIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: updateMilestoneBody } },
    },
  },
  responses: {
    200: jsonResponse("The updated milestone", milestoneDetailSchema),
    400: errorResponse(
      "Invalid body, the start date is after the target date, or a blocking milestone is outside the project or would form a loop",
    ),
    403: errorResponse(
      "No access to the project, or missing project:update permission",
    ),
    404: errorResponse("Milestone not found"),
  },
});

const deleteMilestoneRoute = createRoute({
  method: "delete",
  operationId: "deleteMilestone",
  path: "/{id}",
  tags: ["Milestones"],
  summary: "Delete milestone",
  description:
    "Delete a milestone by ID. The tasks that belong to it keep existing, they just lose the milestone.",
  middleware: [
    workspaceAccess.fromMilestone("id"),
    requireWorkspacePermission({ project: ["update"] }),
  ] as const,
  request: { params: milestoneIdParam },
  responses: {
    200: jsonResponse("The deleted milestone", milestoneSchema),
    403: errorResponse(
      "No access to the project, or missing project:update permission",
    ),
    404: errorResponse("Milestone not found"),
  },
});

const milestone = apiRouter()
  .openapi(getProjectMilestonesRoute, async (c) =>
    c.json(await getMilestones(c.req.valid("param").projectId), 200),
  )
  .openapi(createMilestoneRoute, async (c) => {
    const { projectId } = c.req.valid("param");
    const body = c.req.valid("json");

    return c.json(await createMilestone(projectId, body), 200);
  })
  .openapi(reorderMilestonesRoute, async (c) => {
    const { projectId } = c.req.valid("param");
    const { milestones } = c.req.valid("json");

    return c.json(await reorderMilestones(projectId, milestones), 200);
  })
  .openapi(getWorkspaceRoadmapRoute, async (c) =>
    c.json(
      await getWorkspaceRoadmap(
        c.req.valid("param").workspaceId,
        c.get("userId"),
      ),
      200,
    ),
  )
  .openapi(updateMilestoneRoute, async (c) =>
    c.json(
      await updateMilestone(c.req.valid("param").id, c.req.valid("json")),
      200,
    ),
  )
  .openapi(deleteMilestoneRoute, async (c) =>
    c.json(await deleteMilestone(c.req.valid("param").id), 200),
  );

export default milestone;

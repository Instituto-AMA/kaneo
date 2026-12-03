import { HTTPException } from "hono/http-exception";
import {
  apiRouter,
  type BaseVariables,
  createRoute,
  errorResponse,
  jsonResponse,
} from "../openapi";
import {
  hasWorkspacePermission,
  requireWorkspacePermission,
} from "../utils/require-workspace-permission";
import { workspaceAccess } from "../utils/workspace-access-middleware";
import createColumn from "./controllers/create-column";
import deleteColumn from "./controllers/delete-column";
import getColumns from "./controllers/get-columns";
import reorderColumns from "./controllers/reorder-columns";
import updateColumn from "./controllers/update-column";
import { columnListSchema, columnSchema } from "./response";
import {
  columnParam,
  createColumnBody,
  deleteColumnQuery,
  projectIdParam,
  reorderColumnsBody,
  updateColumnBody,
} from "./schema";

const getColumnsRoute = createRoute({
  method: "get",
  operationId: "getColumns",
  path: "/{projectId}",
  tags: ["Columns"],
  summary: "Get columns",
  description: "Get a project's board columns, ordered by position.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ project: ["read"] }),
  ] as const,
  request: { params: projectIdParam },
  responses: {
    200: jsonResponse("List of columns ordered by position", columnListSchema),
    403: errorResponse("No access to the project, or missing read permission"),
    404: errorResponse("Project not found"),
  },
});

const createColumnRoute = createRoute({
  method: "post",
  operationId: "createColumn",
  path: "/{projectId}",
  tags: ["Columns"],
  summary: "Create column",
  description:
    "Add a column to the end of a project's board. The slug is derived from the name, with a numeric suffix such as `-2` when another column in the project already uses it.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ project: ["update"] }),
  ] as const,
  request: {
    params: projectIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: createColumnBody } },
    },
  },
  responses: {
    200: jsonResponse("The created column", columnSchema),
    400: errorResponse("Invalid body"),
    403: errorResponse(
      "No access to the project, or missing project:update permission",
    ),
    409: errorResponse("The slug is reserved for a virtual task status"),
    404: errorResponse("Project not found"),
  },
});

const reorderColumnsRoute = createRoute({
  method: "put",
  operationId: "reorderColumns",
  path: "/reorder/{projectId}",
  tags: ["Columns"],
  summary: "Reorder columns",
  description:
    "Set new positions for a project's columns and return the whole board in its new order.",
  middleware: [
    workspaceAccess.fromProject("projectId"),
    requireWorkspacePermission({ project: ["update"] }),
  ] as const,
  request: {
    params: projectIdParam,
    body: {
      required: true,
      content: { "application/json": { schema: reorderColumnsBody } },
    },
  },
  responses: {
    200: jsonResponse("The reordered columns", columnListSchema),
    400: errorResponse("A column does not belong to this project"),
    403: errorResponse(
      "No access to the project, or missing project:update permission",
    ),
    404: errorResponse("Project not found"),
  },
});

const updateColumnRoute = createRoute({
  method: "put",
  operationId: "updateColumn",
  path: "/{id}",
  tags: ["Columns"],
  summary: "Update column",
  description:
    "Update a column. Omitted fields are left unchanged; icon and color accept null to clear them.",
  middleware: [
    workspaceAccess.fromColumn("id"),
    requireWorkspacePermission({ project: ["update"] }),
  ] as const,
  request: {
    params: columnParam,
    body: {
      required: true,
      content: { "application/json": { schema: updateColumnBody } },
    },
  },
  responses: {
    200: jsonResponse("The updated column", columnSchema),
    400: errorResponse("Invalid body"),
    403: errorResponse(
      "No access to the project, or missing project:update permission",
    ),
    404: errorResponse("Column not found"),
  },
});

const deleteColumnRoute = createRoute({
  method: "delete",
  operationId: "deleteColumn",
  path: "/{id}",
  tags: ["Columns"],
  summary: "Delete column",
  description:
    "Delete a column. When the column still contains tasks, pass `deleteTasks=true` (requires `task:delete`) to delete the column and its tasks together, or `moveToColumnId` (requires `task:update`) to move them to another column in the same project first; otherwise HTTP 409 is returned.",
  middleware: [
    workspaceAccess.fromColumn("id"),
    requireWorkspacePermission({ project: ["update"] }),
  ] as const,
  request: { params: columnParam, query: deleteColumnQuery },
  responses: {
    200: jsonResponse("The deleted column", columnSchema),
    400: errorResponse("Invalid query parameters or destination column"),
    403: errorResponse(
      "No access to the project, or missing project:update, task:delete, or task:update permission",
    ),
    409: errorResponse("The column still contains tasks"),
    404: errorResponse("Column not found"),
  },
});

const column = apiRouter<BaseVariables>()
  .openapi(getColumnsRoute, async (c) =>
    c.json(await getColumns(c.req.valid("param").projectId), 200),
  )
  .openapi(createColumnRoute, async (c) => {
    const { projectId } = c.req.valid("param");
    const { name, icon, color, isFinal } = c.req.valid("json");
    return c.json(
      await createColumn({ projectId, name, icon, color, isFinal }),
      200,
    );
  })
  .openapi(reorderColumnsRoute, async (c) => {
    const { projectId } = c.req.valid("param");
    const { columns } = c.req.valid("json");
    return c.json(await reorderColumns(projectId, columns), 200);
  })
  .openapi(updateColumnRoute, async (c) =>
    c.json(
      await updateColumn(c.req.valid("param").id, c.req.valid("json")),
      200,
    ),
  )
  .openapi(deleteColumnRoute, async (c) => {
    const query = c.req.valid("query");
    const shouldDeleteTasks = query.deleteTasks === "true";

    if (shouldDeleteTasks && query.moveToColumnId) {
      throw new HTTPException(400, {
        message: "Specify either deleteTasks or moveToColumnId, not both",
      });
    }
    if (
      shouldDeleteTasks &&
      !(await hasWorkspacePermission(c, { task: ["delete"] }))
    ) {
      throw new HTTPException(403, {
        message: "Missing task:delete permission",
      });
    }
    if (
      query.moveToColumnId &&
      !(await hasWorkspacePermission(c, { task: ["update"] }))
    ) {
      throw new HTTPException(403, {
        message: "Missing task:update permission",
      });
    }

    return c.json(
      await deleteColumn(c.req.valid("param").id, {
        deleteTasks: shouldDeleteTasks,
        moveToColumnId: query.moveToColumnId,
        userId: c.get("userId"),
      }),
      200,
    );
  });

export default column;

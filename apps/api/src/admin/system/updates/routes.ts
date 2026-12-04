import {
  apiRouter,
  createRoute,
  errorResponse,
  jsonResponse,
} from "../../../openapi";
import { requireUserSession } from "../../../utils/require-user-session";
import { adminAuditRequest } from "../../audit/admin-audit-request";
import { requireInstancePermission } from "../../roles/require-instance-permission";
import { applySystemUpdate } from "./apply-system-update";
import { getSystemUpdates } from "./get-system-updates";
import {
  adminSystemUpdatesQuery,
  adminSystemUpdatesSchema,
  applySystemUpdateBody,
  selfUpdateStateSchema,
} from "./schema";

const forbidden = errorResponse(
  "The caller lacks the instance permission or used an API key",
);

const getSystemUpdatesRoute = createRoute({
  method: "get",
  operationId: "getAdminSystemUpdates",
  path: "/",
  tags: ["Admin"],
  summary: "Check for new Kaneo releases and self-update status",
  description:
    "Compares this API instance's version against the latest GitHub Release and queries the local zero-downtime updater sidecar if configured. Requires the `system:read` instance permission; API keys are rejected.",
  middleware: [
    requireUserSession,
    requireInstancePermission("system:read"),
  ] as const,
  request: { query: adminSystemUpdatesQuery },
  responses: {
    200: jsonResponse(
      "Release check and updater status",
      adminSystemUpdatesSchema,
    ),
    403: forbidden,
  },
});

const applySystemUpdateRoute = createRoute({
  method: "post",
  operationId: "applyAdminSystemUpdate",
  path: "/apply",
  tags: ["Admin"],
  summary: "Start a zero-downtime server update",
  description:
    "Triggers the configured Swarm or Compose updater service to pull the requested release image and perform a rolling zero-downtime replacement. Requires the `instance:settings` instance permission; API keys are rejected.",
  middleware: [
    requireUserSession,
    requireInstancePermission("instance:settings"),
  ] as const,
  request: {
    body: {
      required: true,
      content: { "application/json": { schema: applySystemUpdateBody } },
    },
  },
  responses: {
    202: jsonResponse("Server update started", selfUpdateStateSchema),
    400: errorResponse("Invalid release version"),
    403: forbidden,
    409: errorResponse(
      "Self-updater is not configured, an update is already running, or the target version is unavailable",
    ),
    502: errorResponse("The updater sidecar rejected or could not be reached"),
  },
});

const adminUpdateRoutes = apiRouter()
  .openapi(getSystemUpdatesRoute, async (c) => {
    const refresh = c.req.valid("query").refresh;
    const payload = await getSystemUpdates({
      forceRefresh: refresh === "true" || refresh === "1",
    });
    return c.json(payload, 200);
  })
  .openapi(applySystemUpdateRoute, async (c) => {
    const state = await applySystemUpdate({
      requestedVersion: c.req.valid("json").version,
      audit: adminAuditRequest(c),
    });
    return c.json(state, 202);
  });

export default adminUpdateRoutes;

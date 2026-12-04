import { z } from "../../../openapi";
import { SEMVER_PATTERN } from "./semver";

export const SELF_UPDATE_PHASES = [
  "idle",
  "pulling",
  "starting",
  "verifying",
  "completed",
  "rolled_back",
  "failed",
] as const;

export const latestReleaseSchema = z.object({
  version: z.string(),
  tagName: z.string(),
  name: z.string(),
  notes: z.string(),
  publishedAt: z.string().nullable(),
  htmlUrl: z.string(),
});

export const selfUpdatePhaseSchema = z.enum(SELF_UPDATE_PHASES);

export const selfUpdateStateSchema = z.object({
  configured: z.boolean(),
  reachable: z.boolean(),
  mode: z.enum(["swarm", "compose"]).nullable(),
  status: selfUpdatePhaseSchema,
  targetVersion: z.string().nullable(),
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  phaseDetail: z.string().nullable(),
  error: z.string().nullable(),
  errorCode: z.string().nullable(),
});

export type SelfUpdatePhase = z.infer<typeof selfUpdatePhaseSchema>;
export type SelfUpdateState = z.infer<typeof selfUpdateStateSchema>;

export const adminSystemUpdatesSchema = z
  .object({
    currentVersion: z.string().nullable(),
    repository: z.string(),
    checkedAt: z.string().openapi({ format: "date-time" }),
    releaseErrorCode: z.string().nullable(),
    latestRelease: latestReleaseSchema.nullable(),
    updateAvailable: z.boolean(),
    selfUpdate: selfUpdateStateSchema,
  })
  .openapi("AdminSystemUpdates");

export const adminSystemUpdatesQuery = z.object({
  refresh: z.enum(["true", "false", "1", "0"]).optional(),
});

export const applySystemUpdateBody = z.object({
  version: z
    .string()
    .regex(
      SEMVER_PATTERN,
      "Expected SemVer release version such as 0.2.0 or v0.2.0",
    ),
});

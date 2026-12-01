import { HTTPException } from "hono/http-exception";

export function parseMilestoneDate(
  value: string | null | undefined,
): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new HTTPException(400, { message: "Invalid date" });
  }

  return parsed;
}

export function assertMilestoneRange(start: Date | null, target: Date | null) {
  if (start && target && start.getTime() > target.getTime()) {
    throw new HTTPException(400, {
      message: "The start date can't be after the target date",
    });
  }
}

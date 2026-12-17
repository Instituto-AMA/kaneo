import { createId } from "@paralleldrive/cuid2";
import { HTTPException } from "hono/http-exception";
import type { MilestoneCheckpoint } from "../checkpoint";
import { normalizeCalendarDateInput } from "./parse-milestone-dates";

/**
 * Turns the checkpoints of a request into stored ones: each gets an id (an
 * existing one is kept) and a normalised date, and the list is sorted by date.
 */
export function parseCheckpoints(
  input: { id?: string; name: string; date: string }[],
): MilestoneCheckpoint[] {
  return input
    .map((checkpoint) => {
      const date = new Date(normalizeCalendarDateInput(checkpoint.date));
      if (!checkpoint.date || Number.isNaN(date.getTime())) {
        throw new HTTPException(400, { message: "Invalid checkpoint date" });
      }
      return {
        id: checkpoint.id || createId(),
        name: checkpoint.name,
        date: date.toISOString(),
      };
    })
    .sort((left, right) => left.date.localeCompare(right.date));
}

import { parseDate } from "@/components/timeline/parse-date";
import { calendarDayKey, toCalendarIso } from "@/lib/calendar-date";
import type {
  MilestoneCheckpoint,
  MilestoneCheckpointInput,
} from "@/types/milestone";

/** A checkpoint row being edited in the milestone dialog. */
export type CheckpointDraft = {
  /** Stable React key; a new row has no id until it is saved. */
  key: string;
  id?: string;
  name: string;
  date: Date | null;
};

let nextKey = 0;

export function newCheckpointDraft(): CheckpointDraft {
  nextKey += 1;
  return { key: `new-${nextKey}`, name: "", date: null };
}

export function checkpointDrafts(
  checkpoints: MilestoneCheckpoint[] | undefined,
): CheckpointDraft[] {
  return (checkpoints ?? []).map((checkpoint) => ({
    key: checkpoint.id,
    id: checkpoint.id,
    name: checkpoint.name,
    date: parseDate(checkpoint.date),
  }));
}

/** A row is complete when it has a name and a date; blank rows are dropped. */
export function isBlankDraft(draft: CheckpointDraft): boolean {
  return !draft.name.trim() && !draft.date;
}

export function isIncompleteDraft(draft: CheckpointDraft): boolean {
  return !isBlankDraft(draft) && (!draft.name.trim() || !draft.date);
}

export function checkpointInputs(
  drafts: CheckpointDraft[],
): MilestoneCheckpointInput[] {
  return drafts
    .filter((draft) => !isBlankDraft(draft) && draft.date)
    .map((draft) => ({
      ...(draft.id ? { id: draft.id } : {}),
      name: draft.name.trim(),
      date: toCalendarIso(draft.date as Date),
    }));
}

/** Whether the edited list differs from the saved one, ignoring order. */
export function checkpointsChanged(
  saved: MilestoneCheckpoint[] | undefined,
  next: MilestoneCheckpointInput[],
): boolean {
  const key = (checkpoint: { id?: string; name: string; date: string }) => {
    const parsed = parseDate(checkpoint.date);
    return `${checkpoint.id ?? ""}|${checkpoint.name}|${parsed ? calendarDayKey(parsed) : checkpoint.date}`;
  };
  const before = (saved ?? []).map(key).sort();
  const after = next.map(key).sort();
  return (
    before.length !== after.length ||
    before.some((entry, index) => entry !== after[index])
  );
}

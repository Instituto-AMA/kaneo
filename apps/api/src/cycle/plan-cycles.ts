import type { CycleCadence } from "../database/schema";
import {
  addDays,
  currentCycleStart,
  diffDays,
  nextRange,
} from "./cycle-calendar";

export type ExistingCycleForPlan = {
  id: string;
  number: number;
  startsOn: string;
  endsOn: string;
  isManual?: boolean;
  isOff?: boolean;
  closedAt: Date | null;
};

export type CyclePlanSettings = {
  cadence: CycleCadence;
  startWeekday: number;
  upcomingCount: number;
};

export type PlannedCycleCreate = {
  number: number;
  startsOn: string;
  endsOn: string;
};

export type PlannedCycleUpdate = {
  id: string;
  startsOn: string;
  endsOn: string;
};

export type CyclePlanResult = {
  toCreate: PlannedCycleCreate[];
  toUpdate: PlannedCycleUpdate[];
};

export function cascadeFollowingCycles(
  editedEndsOn: string,
  followingOpenCycles: ExistingCycleForPlan[],
  settings: Pick<CyclePlanSettings, "cadence">,
): PlannedCycleUpdate[] {
  const sorted = [...followingOpenCycles].sort((a, b) => a.number - b.number);
  const toUpdate: PlannedCycleUpdate[] = [];
  let cursorEndsOn = editedEndsOn;

  for (const follower of sorted) {
    const expected = follower.isManual
      ? {
          startsOn: cursorEndsOn,
          endsOn: addDays(
            cursorEndsOn,
            Math.max(1, diffDays(follower.startsOn, follower.endsOn)),
          ),
        }
      : nextRange(settings.cadence, cursorEndsOn);

    if (
      follower.startsOn !== expected.startsOn ||
      follower.endsOn !== expected.endsOn
    ) {
      toUpdate.push({
        id: follower.id,
        startsOn: expected.startsOn,
        endsOn: expected.endsOn,
      });
    }
    cursorEndsOn = expected.endsOn;
  }

  return toUpdate;
}

export function planCycles(
  existingCycles: ExistingCycleForPlan[],
  settings: CyclePlanSettings,
  today: string,
): CyclePlanResult {
  const sorted = [...existingCycles].sort((a, b) => a.number - b.number);
  let nextNumber = sorted.reduce(
    (max, cycle) => (cycle.number > max ? cycle.number : max),
    0,
  );

  const activeOpen = sorted.filter(
    (cycle) => cycle.closedAt === null && cycle.endsOn > today,
  );

  const toCreate: PlannedCycleCreate[] = [];
  const toUpdate: PlannedCycleUpdate[] = [];

  const currentExisting = activeOpen.find(
    (cycle) => cycle.startsOn <= today && today < cycle.endsOn,
  );

  let cursorEndsOn: string;
  let futureExisting: ExistingCycleForPlan[];

  if (currentExisting) {
    // Current cycle keeps its dates even when cadence or startWeekday changes.
    cursorEndsOn = currentExisting.endsOn;
    futureExisting = activeOpen.filter(
      (cycle) => cycle.id !== currentExisting.id,
    );
  } else if (activeOpen.length > 0) {
    const [firstOpen, ...restOpen] = activeOpen;
    if (firstOpen?.isManual) {
      // Preserve a manually scheduled future cycle rather than snapping it back.
      cursorEndsOn = firstOpen.endsOn;
      futureExisting = restOpen;
    } else {
      const currentRange = nextRange(
        settings.cadence,
        currentCycleStart(settings, today),
      );
      if (
        firstOpen &&
        (firstOpen.startsOn !== currentRange.startsOn ||
          firstOpen.endsOn !== currentRange.endsOn)
      ) {
        toUpdate.push({
          id: firstOpen.id,
          startsOn: currentRange.startsOn,
          endsOn: currentRange.endsOn,
        });
      }
      cursorEndsOn = currentRange.endsOn;
      futureExisting = restOpen;
    }
  } else {
    const currentRange = nextRange(
      settings.cadence,
      currentCycleStart(settings, today),
    );
    nextNumber += 1;
    toCreate.push({
      number: nextNumber,
      startsOn: currentRange.startsOn,
      endsOn: currentRange.endsOn,
    });
    cursorEndsOn = currentRange.endsOn;
    futureExisting = [];
  }

  for (const future of futureExisting) {
    if (future.isManual) {
      if (future.startsOn < cursorEndsOn) {
        const duration = Math.max(1, diffDays(future.startsOn, future.endsOn));
        const shiftedEndsOn = addDays(cursorEndsOn, duration);
        toUpdate.push({
          id: future.id,
          startsOn: cursorEndsOn,
          endsOn: shiftedEndsOn,
        });
        cursorEndsOn = shiftedEndsOn;
      } else {
        cursorEndsOn = future.endsOn;
      }
      continue;
    }

    const expected = nextRange(settings.cadence, cursorEndsOn);
    if (
      future.startsOn !== expected.startsOn ||
      future.endsOn !== expected.endsOn
    ) {
      toUpdate.push({
        id: future.id,
        startsOn: expected.startsOn,
        endsOn: expected.endsOn,
      });
    }
    cursorEndsOn = expected.endsOn;
  }

  // Off/recess cycles do not count toward the active upcoming quota, so marking
  // a cycle as off automatically queues an extra active cycle on the next date.
  const activeFutureCount = futureExisting.filter(
    (cycle) => !cycle.isOff,
  ).length;

  const missingUpcoming = Math.max(
    0,
    settings.upcomingCount - activeFutureCount,
  );

  for (let i = 0; i < missingUpcoming; i += 1) {
    const range = nextRange(settings.cadence, cursorEndsOn);
    nextNumber += 1;
    toCreate.push({
      number: nextNumber,
      startsOn: range.startsOn,
      endsOn: range.endsOn,
    });
    cursorEndsOn = range.endsOn;
  }

  return { toCreate, toUpdate };
}

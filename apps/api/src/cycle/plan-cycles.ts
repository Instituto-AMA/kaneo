import type { CycleCadence } from "../database/schema";
import { currentCycleStart, nextRange } from "./cycle-calendar";

export type ExistingCycleForPlan = {
  id: string;
  number: number;
  startsOn: string;
  endsOn: string;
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
    // Open cycles exist in the future without an active current cycle: anchor the
    // earliest open cycle to the current period so cycle numbers stay chronological.
    const [firstOpen, ...restOpen] = activeOpen;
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

  const missingUpcoming = Math.max(
    0,
    settings.upcomingCount - futureExisting.length,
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

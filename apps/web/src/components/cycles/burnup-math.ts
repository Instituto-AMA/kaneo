import type { CycleBurnupPoint } from "@/types/cycle";

export type NiceScale = {
  domainMax: number;
  ticks: number[];
};

export function niceYScale(maxValue: number, targetTicks = 4): NiceScale {
  const safeMax = Math.max(0, maxValue);
  if (safeMax === 0) {
    return { domainMax: 4, ticks: [0, 1, 2, 3, 4] };
  }

  const rawStep = safeMax / targetTicks;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const residual = rawStep / magnitude;

  let niceMultiplier = 1;
  if (residual > 5) {
    niceMultiplier = 10;
  } else if (residual > 2) {
    niceMultiplier = 5;
  } else if (residual > 1) {
    niceMultiplier = 2;
  }

  const step = Math.max(1, Math.round(niceMultiplier * magnitude));
  const domainMax = Math.ceil(safeMax / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= domainMax; v += step) {
    ticks.push(v);
  }

  return { domainMax, ticks };
}

export type BurnupPadding = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type BurnupPointCoord = {
  index: number;
  day: string;
  x: number;
  scopeY: number;
  startedY: number;
  completedY: number;
  point: CycleBurnupPoint;
};

export function buildBurnupGeometry({
  days,
  series,
  today,
  targetScopePoints,
  width,
  height,
  padding,
}: {
  days: string[];
  series: CycleBurnupPoint[];
  today: string;
  targetScopePoints: number;
  width: number;
  height: number;
  padding: BurnupPadding;
}) {
  const plotWidth = Math.max(1, width - padding.left - padding.right);
  const plotHeight = Math.max(1, height - padding.top - padding.bottom);

  const maxSeriesPoints = series.reduce(
    (max, item) =>
      Math.max(
        max,
        item.scopePoints,
        item.completedPoints + item.startedPoints,
        item.completedPoints,
      ),
    0,
  );
  const scale = niceYScale(Math.max(targetScopePoints, maxSeriesPoints), 4);

  const dayIndexMap = new Map(days.map((d, idx) => [d, idx]));
  const denomX = Math.max(1, days.length - 1);

  const xForIndex = (index: number) =>
    days.length <= 1
      ? padding.left + plotWidth / 2
      : padding.left + (index / denomX) * plotWidth;

  const yForValue = (value: number) => {
    const clamped = Math.max(0, Math.min(scale.domainMax, value));
    return padding.top + plotHeight - (clamped / scale.domainMax) * plotHeight;
  };

  const baselineY = yForValue(0);

  const coords: BurnupPointCoord[] = series
    .map((point) => {
      const idx = dayIndexMap.get(point.day);
      if (idx === undefined) return null;
      const cumulativeStarted = Math.min(
        point.scopePoints,
        point.completedPoints + point.startedPoints,
      );
      return {
        index: idx,
        day: point.day,
        x: xForIndex(idx),
        scopeY: yForValue(point.scopePoints),
        startedY: yForValue(cumulativeStarted),
        completedY: yForValue(point.completedPoints),
        point,
      };
    })
    .filter((item): item is BurnupPointCoord => item !== null);

  const toPath = (pickY: (c: BurnupPointCoord) => number) =>
    coords
      .map(
        (c, i) =>
          `${i === 0 ? "M" : "L"} ${c.x.toFixed(2)} ${pickY(c).toFixed(2)}`,
      )
      .join(" ");

  const scopePath = toPath((c) => c.scopeY);
  const startedPath = toPath((c) => c.startedY);
  const completedPath = toPath((c) => c.completedY);

  const completedAreaPath =
    coords.length > 0
      ? `${completedPath} L ${coords[coords.length - 1]!.x.toFixed(2)} ${baselineY.toFixed(2)} L ${coords[0]!.x.toFixed(2)} ${baselineY.toFixed(2)} Z`
      : "";

  const idealStart = { x: xForIndex(0), y: baselineY };
  const idealEnd = {
    x: xForIndex(Math.max(0, days.length - 1)),
    y: yForValue(targetScopePoints),
  };

  const todayIdx = dayIndexMap.get(today);
  const todayX = todayIdx !== undefined ? xForIndex(todayIdx) : null;

  return {
    scale,
    baselineY,
    plotWidth,
    plotHeight,
    xForIndex,
    yForValue,
    coords,
    scopePath,
    startedPath,
    completedPath,
    completedAreaPath,
    idealStart,
    idealEnd,
    todayIndex: todayIdx ?? null,
    todayX,
  };
}

export function computeBreakdownPercent(item: {
  completedPoints: number;
  scopePoints: number;
  completedCount: number;
  scopeCount: number;
}): number {
  if (item.scopePoints > 0) {
    return Math.min(
      100,
      Math.max(0, Math.round((item.completedPoints / item.scopePoints) * 100)),
    );
  }
  if (item.scopeCount > 0) {
    return Math.min(
      100,
      Math.max(0, Math.round((item.completedCount / item.scopeCount) * 100)),
    );
  }
  return 0;
}

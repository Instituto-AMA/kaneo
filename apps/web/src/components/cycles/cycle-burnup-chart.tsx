import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { CycleBurnupPoint } from "@/types/cycle";
import { buildBurnupGeometry } from "./burnup-math";
import { formatIsoDateShort } from "./cycle-format";

type CycleBurnupChartProps = {
  days: string[];
  series: CycleBurnupPoint[];
  today: string;
  targetScopePoints: number;
};

const CHART_HEIGHT = 224;
const PADDING = { top: 18, right: 16, bottom: 28, left: 36 };

export function CycleBurnupChart({
  days,
  series,
  today,
  targetScopePoints,
}: CycleBurnupChartProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [hoverDayIndex, setHoverDayIndex] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      const next = el.clientWidth;
      if (next > 0) setWidth(next);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (days.length === 0) {
    return null;
  }

  const geom = buildBurnupGeometry({
    days,
    series,
    today,
    targetScopePoints,
    width,
    height: CHART_HEIGHT,
    padding: PADDING,
  });

  const coordByDayIndex = new Map(geom.coords.map((c) => [c.index, c]));
  const activeIndex =
    hoverDayIndex !== null && hoverDayIndex >= 0 && hoverDayIndex < days.length
      ? hoverDayIndex
      : null;
  const activeDay = activeIndex !== null ? days[activeIndex] : null;
  const activeCoord =
    activeIndex !== null ? (coordByDayIndex.get(activeIndex) ?? null) : null;
  const activeX = activeIndex !== null ? geom.xForIndex(activeIndex) : null;
  const idealAtActive =
    activeIndex !== null && days.length > 1
      ? Math.round((activeIndex / (days.length - 1)) * targetScopePoints * 10) /
        10
      : targetScopePoints;

  const lastCoord = geom.coords[geom.coords.length - 1] ?? null;

  const xTickIndices = (() => {
    if (days.length <= 7) return days.map((_, i) => i);
    const lastIdx = days.length - 1;
    const step = Math.max(1, Math.ceil(lastIdx / 5));
    const indices: number[] = [];
    for (let i = 0; i < lastIdx; i += step) {
      indices.push(i);
    }
    if (
      indices.length > 1 &&
      lastIdx - (indices[indices.length - 1] ?? 0) < Math.ceil(step / 2)
    ) {
      indices[indices.length - 1] = lastIdx;
    } else {
      indices.push(lastIdx);
    }
    return indices;
  })();

  const updatePointerIndex = (clientX: number, rect: DOMRect) => {
    const relX = clientX - rect.left - PADDING.left;
    const ratio = Math.max(0, Math.min(1, relX / geom.plotWidth));
    const nearest = Math.round(ratio * Math.max(0, days.length - 1));
    setHoverDayIndex(nearest);
  };

  return (
    <section
      ref={containerRef}
      aria-label={t("tasks:cycles.chart.title")}
      className="relative flex flex-col gap-2 py-4 [--series-completed:#257de0] [--series-started:#f47230] dark:[--series-completed:#338ced] dark:[--series-started:#e76624]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-medium text-[13px] text-foreground">
          {t("tasks:cycles.chart.title")}
        </h2>
        <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded-full bg-muted-foreground" />
            {t("tasks:cycles.stats.scope")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded-full bg-[var(--series-started)]" />
            {t("tasks:cycles.stats.started")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-[2px] border border-[var(--series-completed)] bg-[var(--series-completed)]/15" />
            {t("tasks:cycles.stats.completed")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 border-muted-foreground/70 border-t border-dashed" />
            {t("tasks:cycles.chart.ideal")}
          </span>
        </div>
      </div>

      <div
        role="slider"
        tabIndex={0}
        aria-label={t("tasks:cycles.chart.title")}
        aria-valuemin={0}
        aria-valuemax={Math.max(0, days.length - 1)}
        aria-valuenow={activeIndex ?? lastCoord?.index ?? 0}
        aria-valuetext={activeDay ? formatIsoDateShort(activeDay) : undefined}
        className="relative rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onPointerMove={(event) =>
          updatePointerIndex(
            event.clientX,
            event.currentTarget.getBoundingClientRect(),
          )
        }
        onPointerLeave={() => setHoverDayIndex(null)}
        onFocus={() => {
          if (hoverDayIndex === null) {
            setHoverDayIndex(
              lastCoord ? lastCoord.index : Math.max(0, days.length - 1),
            );
          }
        }}
        onBlur={() => setHoverDayIndex(null)}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            setHoverDayIndex((prev) =>
              Math.max(0, (prev ?? days.length - 1) - 1),
            );
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            setHoverDayIndex((prev) =>
              Math.min(days.length - 1, (prev ?? 0) + 1),
            );
          }
        }}
      >
        <svg
          width="100%"
          height={CHART_HEIGHT}
          viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
          aria-hidden="true"
          className="block select-none overflow-visible"
        >
          {geom.scale.ticks.map((tick) => {
            const y = geom.yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={PADDING.left}
                  y1={y}
                  x2={width - PADDING.right}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                <text
                  x={PADDING.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="var(--muted-foreground)"
                  className="text-[11px] tabular-nums"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {xTickIndices.map((idx) => {
            const x = geom.xForIndex(idx);
            const day = days[idx]!;
            return (
              <text
                key={day}
                x={x}
                y={CHART_HEIGHT - 6}
                textAnchor={
                  idx === 0
                    ? "start"
                    : idx === days.length - 1
                      ? "end"
                      : "middle"
                }
                fill="var(--muted-foreground)"
                className="text-[11px] tabular-nums"
              >
                {formatIsoDateShort(day)}
              </text>
            );
          })}

          <line
            x1={geom.idealStart.x}
            y1={geom.idealStart.y}
            x2={geom.idealEnd.x}
            y2={geom.idealEnd.y}
            stroke="var(--muted-foreground)"
            strokeOpacity="0.55"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {geom.todayX !== null && (
            <g>
              <line
                x1={geom.todayX}
                y1={PADDING.top}
                x2={geom.todayX}
                y2={geom.baselineY}
                stroke="var(--foreground)"
                strokeOpacity="0.22"
                strokeWidth="1"
              />
              <text
                x={geom.todayX}
                y={PADDING.top - 5}
                textAnchor="middle"
                fill="var(--muted-foreground)"
                className="font-medium text-[10px]"
              >
                {t("tasks:cycles.chart.today")}
              </text>
            </g>
          )}

          {geom.completedAreaPath && (
            <path
              d={geom.completedAreaPath}
              fill="var(--series-completed)"
              fillOpacity="0.1"
            />
          )}

          {geom.scopePath && (
            <path
              d={geom.scopePath}
              fill="none"
              stroke="var(--muted-foreground)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {geom.startedPath && (
            <path
              d={geom.startedPath}
              fill="none"
              stroke="var(--series-started)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {geom.completedPath && (
            <path
              d={geom.completedPath}
              fill="none"
              stroke="var(--series-completed)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {lastCoord && (
            <g>
              <circle
                cx={lastCoord.x}
                cy={lastCoord.scopeY}
                r="4"
                fill="var(--muted-foreground)"
                stroke="var(--background)"
                strokeWidth="2"
              />
              <circle
                cx={lastCoord.x}
                cy={lastCoord.startedY}
                r="4"
                fill="var(--series-started)"
                stroke="var(--background)"
                strokeWidth="2"
              />
              <circle
                cx={lastCoord.x}
                cy={lastCoord.completedY}
                r="4"
                fill="var(--series-completed)"
                stroke="var(--background)"
                strokeWidth="2"
              />
            </g>
          )}

          {activeX !== null && (
            <line
              x1={activeX}
              y1={PADDING.top}
              x2={activeX}
              y2={geom.baselineY}
              stroke="var(--foreground)"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
          )}
        </svg>

        {activeDay && activeX !== null && (
          <div
            role="status"
            style={{
              left:
                activeX > width * 0.62
                  ? `${Math.max(8, activeX - 188)}px`
                  : `${Math.min(width - 188, activeX + 12)}px`,
              top: `${PADDING.top + 4}px`,
            }}
            className="pointer-events-none absolute z-10 w-44 rounded-lg border border-border bg-popover px-2.5 py-2 text-popover-foreground text-xs shadow-md"
          >
            <div className="mb-1.5 font-medium text-foreground">
              {formatIsoDateShort(activeDay)}
            </div>
            {activeCoord ? (
              <div className="flex flex-col gap-1 tabular-nums">
                <div className="flex items-center gap-2">
                  <span className="h-0.5 w-2.5 shrink-0 rounded-full bg-muted-foreground" />
                  <span className="font-semibold text-foreground">
                    {activeCoord.point.scopePoints}
                  </span>
                  <span className="text-muted-foreground">
                    {t("tasks:cycles.stats.scope")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-0.5 w-2.5 shrink-0 rounded-full bg-[var(--series-started)]" />
                  <span className="font-semibold text-foreground">
                    {activeCoord.point.startedPoints}
                  </span>
                  <span className="text-muted-foreground">
                    {t("tasks:cycles.stats.started")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-0.5 w-2.5 shrink-0 rounded-full bg-[var(--series-completed)]" />
                  <span className="font-semibold text-foreground">
                    {activeCoord.point.completedPoints}
                  </span>
                  <span className="text-muted-foreground">
                    {t("tasks:cycles.stats.completed")}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-muted-foreground">
                {t("tasks:cycles.chart.ideal")}:{" "}
                <span className="font-semibold text-foreground tabular-nums">
                  {idealAtActive}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

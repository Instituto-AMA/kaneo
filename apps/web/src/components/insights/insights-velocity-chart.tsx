import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { niceYScale } from "@/components/cycles/burnup-math";
import { formatCycleTitle } from "@/components/cycles/cycle-format";
import type { WorkspaceInsightsCyclePoint } from "@/types/cycle";

type InsightsVelocityChartProps = {
  cycles: WorkspaceInsightsCyclePoint[];
  onOpenCycle: (projectId: string, cycleId: string) => void;
};

const CHART_HEIGHT = 240;
const PADDING = { top: 20, right: 16, bottom: 40, left: 40 };

function roundedTopBarPath(
  x: number,
  y: number,
  width: number,
  height: number,
  radius = 4,
): string {
  if (height <= 0) return "";
  const r = Math.min(radius, width / 2, height);
  return [
    `M ${x.toFixed(2)} ${(y + height).toFixed(2)}`,
    `L ${x.toFixed(2)} ${(y + r).toFixed(2)}`,
    `Q ${x.toFixed(2)} ${y.toFixed(2)} ${(x + r).toFixed(2)} ${y.toFixed(2)}`,
    `L ${(x + width - r).toFixed(2)} ${y.toFixed(2)}`,
    `Q ${(x + width).toFixed(2)} ${y.toFixed(2)} ${(x + width).toFixed(2)} ${(y + r).toFixed(2)}`,
    `L ${(x + width).toFixed(2)} ${(y + height).toFixed(2)}`,
    "Z",
  ].join(" ");
}

export function InsightsVelocityChart({
  cycles,
  onOpenCycle,
}: InsightsVelocityChartProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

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

  if (cycles.length === 0) {
    return null;
  }

  const plotWidth = Math.max(1, width - PADDING.left - PADDING.right);
  const plotHeight = Math.max(1, CHART_HEIGHT - PADDING.top - PADDING.bottom);

  const maxPoints = cycles.reduce(
    (max, item) =>
      Math.max(
        max,
        item.committedPoints,
        item.completedPoints,
        item.movingAverageCompleted,
      ),
    0,
  );
  const scale = niceYScale(maxPoints, 4);
  const baselineY = PADDING.top + plotHeight;

  const yForValue = (val: number) => {
    const clamped = Math.max(0, Math.min(scale.domainMax, val));
    return baselineY - (clamped / scale.domainMax) * plotHeight;
  };

  const slotWidth = plotWidth / cycles.length;
  const barGap = 2;
  const barWidth = Math.max(
    4,
    Math.min(18, Math.floor((slotWidth * 0.64 - barGap) / 2)),
  );

  const multiProject = new Set(cycles.map((cycle) => cycle.projectId)).size > 1;
  const fallback = (num: number) =>
    t("tasks:cycles.numberedTitle", { number: num });

  const movingPath = cycles
    .map((cycle, index) => {
      const cx = PADDING.left + slotWidth * index + slotWidth / 2;
      const cy = yForValue(cycle.movingAverageCompleted);
      return `${index === 0 ? "M" : "L"} ${cx.toFixed(2)} ${cy.toFixed(2)}`;
    })
    .join(" ");

  const activeCycle =
    activeIndex !== null && activeIndex >= 0 && activeIndex < cycles.length
      ? cycles[activeIndex]
      : null;
  const activeCenterX =
    activeIndex !== null
      ? PADDING.left + slotWidth * activeIndex + slotWidth / 2
      : null;

  return (
    <section
      ref={containerRef}
      aria-label={t("workspace:insights.velocity.title")}
      className="relative flex flex-col gap-3 pb-6 [--vel-average:#f47230] [--vel-committed:color-mix(in_oklab,var(--muted-foreground)_32%,transparent)] [--vel-completed:#257de0] dark:[--vel-average:#e76624] dark:[--vel-completed:#338ced]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-medium text-sm text-foreground">
          {t("workspace:insights.velocity.title")}
        </h2>
        <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-[2px] bg-[var(--vel-committed)]" />
            {t("workspace:insights.velocity.committed")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-[2px] bg-[var(--vel-completed)]" />
            {t("workspace:insights.velocity.completed")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded-full bg-[var(--vel-average)]" />
            {t("workspace:insights.velocity.movingAverage")}
          </span>
        </div>
      </div>

      <div className="relative">
        <svg
          width="100%"
          height={CHART_HEIGHT}
          viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
          className="block select-none overflow-visible"
        >
          {scale.ticks.map((tick) => {
            const y = yForValue(tick);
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

          {cycles.map((cycle, index) => {
            const centerX = PADDING.left + slotWidth * index + slotWidth / 2;
            const groupStart = centerX - (barWidth * 2 + barGap) / 2;
            const committedY = yForValue(cycle.committedPoints);
            const committedH = baselineY - committedY;
            const completedY = yForValue(cycle.completedPoints);
            const completedH = baselineY - completedY;
            const showLabel =
              cycles.length <= 10 ||
              index % Math.ceil(cycles.length / 8) === 0 ||
              index === cycles.length - 1;
            const shortLabel = multiProject
              ? `${cycle.projectSlug}-${cycle.number}`
              : `#${cycle.number}`;
            const isHovered = activeIndex === index;

            return (
              <g
                key={cycle.cycleId}
                role="button"
                tabIndex={0}
                aria-label={`${cycle.projectName} · ${formatCycleTitle(cycle, fallback)}`}
                onClick={() => onOpenCycle(cycle.projectId, cycle.cycleId)}
                onPointerEnter={() => setActiveIndex(index)}
                onPointerLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(index)}
                onBlur={() => setActiveIndex(null)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onOpenCycle(cycle.projectId, cycle.cycleId);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                <rect
                  x={PADDING.left + slotWidth * index}
                  y={PADDING.top}
                  width={slotWidth}
                  height={plotHeight + 24}
                  fill={isHovered ? "var(--accent)" : "transparent"}
                  fillOpacity={isHovered ? 0.35 : 0}
                  rx="4"
                />

                {committedH > 0 && (
                  <path
                    d={roundedTopBarPath(
                      groupStart,
                      committedY,
                      barWidth,
                      committedH,
                    )}
                    fill="var(--vel-committed)"
                  />
                )}

                {completedH > 0 && (
                  <path
                    d={roundedTopBarPath(
                      groupStart + barWidth + barGap,
                      completedY,
                      barWidth,
                      completedH,
                    )}
                    fill="var(--vel-completed)"
                  />
                )}

                {showLabel && (
                  <text
                    x={centerX}
                    y={CHART_HEIGHT - 12}
                    textAnchor="middle"
                    fill="var(--muted-foreground)"
                    className="text-[11px] tabular-nums"
                  >
                    {shortLabel}
                  </text>
                )}
              </g>
            );
          })}

          {movingPath && (
            <path
              d={movingPath}
              fill="none"
              stroke="var(--vel-average)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none"
            />
          )}

          {cycles.map((cycle, index) => {
            const cx = PADDING.left + slotWidth * index + slotWidth / 2;
            const cy = yForValue(cycle.movingAverageCompleted);
            return (
              <circle
                key={`${cycle.cycleId}-avg`}
                cx={cx}
                cy={cy}
                r="4"
                fill="var(--vel-average)"
                stroke="var(--background)"
                strokeWidth="2"
                className="pointer-events-none"
              />
            );
          })}
        </svg>

        {activeCycle && activeCenterX !== null && (
          <div
            role="status"
            style={{
              left:
                activeCenterX > width * 0.62
                  ? `${Math.max(8, activeCenterX - 208)}px`
                  : `${Math.min(width - 208, activeCenterX + 12)}px`,
              top: `${PADDING.top + 4}px`,
            }}
            className="pointer-events-none absolute z-10 w-48 rounded-lg border border-border bg-popover px-2.5 py-2 text-popover-foreground text-xs shadow-md"
          >
            <div className="truncate font-medium text-foreground">
              {activeCycle.projectName} ·{" "}
              {formatCycleTitle(activeCycle, fallback)}
            </div>
            <div className="mt-1.5 flex flex-col gap-1 tabular-nums">
              <div className="flex items-center gap-2">
                <span className="h-0.5 w-2.5 shrink-0 rounded-full bg-[var(--vel-committed)]" />
                <span className="font-semibold text-foreground">
                  {activeCycle.committedPoints}
                </span>
                <span className="text-muted-foreground">
                  {t("workspace:insights.velocity.committed")}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-0.5 w-2.5 shrink-0 rounded-full bg-[var(--vel-completed)]" />
                <span className="font-semibold text-foreground">
                  {activeCycle.completedPoints}
                </span>
                <span className="text-muted-foreground">
                  {t("workspace:insights.velocity.completed")}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-0.5 w-2.5 shrink-0 rounded-full bg-[var(--vel-average)]" />
                <span className="font-semibold text-foreground">
                  {activeCycle.movingAverageCompleted}
                </span>
                <span className="text-muted-foreground">
                  {t("workspace:insights.velocity.movingAverage")}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

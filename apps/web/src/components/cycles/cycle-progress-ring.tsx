import { cn } from "@/lib/cn";

type CycleProgressRingProps = {
  percent: number;
  className?: string;
};

export function CycleProgressRing({
  percent,
  className,
}: CycleProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = 5.5;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={cn("size-3.5 shrink-0 -rotate-90", className)}
    >
      <circle
        cx="8"
        cy="8"
        r={radius}
        fill="none"
        stroke="var(--border)"
        strokeWidth="2"
      />
      {clamped > 0 && (
        <circle
          cx="8"
          cy="8"
          r={radius}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      )}
    </svg>
  );
}

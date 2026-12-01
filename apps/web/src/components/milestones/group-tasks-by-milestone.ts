import type Task from "@/types/task";

/**
 * Groups tasks by their milestone. The `null` bucket holds the tasks without
 * a milestone. Buckets keep the board order: by position, then by number.
 */
export function groupTasksByMilestone(
  tasks: Task[],
): Map<string | null, Task[]> {
  const grouped = new Map<string | null, Task[]>();
  const sorted = [...tasks].sort(compareTasks);

  for (const task of sorted) {
    const key = task.milestoneId ?? null;
    const bucket = grouped.get(key);

    if (bucket) {
      bucket.push(task);
    } else {
      grouped.set(key, [task]);
    }
  }

  return grouped;
}

function compareTasks(left: Task, right: Task) {
  const leftPosition = left.position ?? Number.MAX_SAFE_INTEGER;
  const rightPosition = right.position ?? Number.MAX_SAFE_INTEGER;

  if (leftPosition !== rightPosition) return leftPosition - rightPosition;

  return (left.number ?? 0) - (right.number ?? 0);
}

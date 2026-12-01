import { useMemo } from "react";
import { boardMilestoneProgress } from "@/components/milestones/board-milestone-progress";
import useGetMilestones from "@/hooks/queries/milestone/use-get-milestones";
import { useGetTasks } from "@/hooks/queries/task/use-get-tasks";

const EMPTY = { total: 0, completed: 0, planned: 0, canceled: 0 };

/**
 * The project's milestones with progress taken from the live board once it
 * has loaded, so status changes made by anyone show up as they happen. Until
 * the board arrives, the progress the API computed is shown.
 */
function useLiveMilestones(projectId: string) {
  const milestonesQuery = useGetMilestones(projectId);
  const { data: board, isPending: boardPending } = useGetTasks(projectId);
  const milestones = milestonesQuery.data;

  const data = useMemo(() => {
    // The first load streams the board page by page; until it settles the
    // board is partial, so the API numbers stay.
    if (!milestones || !board || boardPending) return milestones;
    const progress = boardMilestoneProgress(board);
    return milestones.map((milestone) => ({
      ...milestone,
      progress: progress.get(milestone.id) ?? EMPTY,
    }));
  }, [milestones, board, boardPending]);

  return { ...milestonesQuery, data };
}

export default useLiveMilestones;

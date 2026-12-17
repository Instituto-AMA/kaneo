import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/components/project/error-message";
import type { Point } from "@/components/timeline/dependency-path";
import type { PlacedBar } from "@/components/timeline/timeline-arrows";
import useUpdateMilestone from "@/hooks/mutations/milestone/use-update-milestone";
import {
  timelineHistory,
  undoAction,
} from "@/components/timeline/timeline-history";
import { toast } from "@/lib/toast";
import type { MilestoneWithProgress } from "@/types/milestone";
import { milestonesBlockedBy } from "./blocked-by-options";

export type ConnectDraft = {
  sourceId: string;
  from: Point;
  to: Point;
  targetId: string | null;
  /** Dropping here would add a new, loop-free dependency. */
  valid: boolean;
};

type UseMilestoneConnectOptions = {
  projectId: string;
  milestones: MilestoneWithProgress[];
  bars: ReadonlyMap<string, PlacedBar>;
  /** The track layer arrows are drawn in; pointer positions map onto it. */
  layerRef: RefObject<HTMLElement | null>;
};

/**
 * Drawing a "blocks" arrow with the mouse: press the connector at the end of
 * one milestone, drag over another and release to make it wait for the
 * first. Escape cancels. A drop that would form a loop is refused with a
 * message instead of a failed request.
 */
export function useMilestoneConnect({
  projectId,
  milestones,
  bars,
  layerRef,
}: UseMilestoneConnectOptions) {
  const { t } = useTranslation();
  const { mutateAsync: updateMilestone } = useUpdateMilestone();
  const [draft, setDraft] = useState<ConnectDraft | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const start = useCallback(
    (sourceId: string, event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      const layer = layerRef.current;
      const source = bars.get(sourceId);
      if (!layer || !source) return;
      cleanupRef.current?.();
      const from = { x: source.endX, y: source.centerY };
      const byId = new Map(milestones.map((m) => [m.id, m]));
      const root = document.documentElement;
      const previousCursor = root.style.cursor;
      root.style.cursor = "crosshair";

      const read = (clientX: number, clientY: number): ConnectDraft => {
        const rect = layer.getBoundingClientRect();
        const targetId =
          document
            .elementFromPoint(clientX, clientY)
            ?.closest<HTMLElement>("[data-milestone-id]")?.dataset
            .milestoneId ?? null;
        const target = targetId ? byId.get(targetId) : undefined;
        const valid = Boolean(
          target &&
          targetId !== sourceId &&
          !target.blockedBy.includes(sourceId) &&
          !milestonesBlockedBy(milestones, targetId as string).has(sourceId),
        );
        return {
          sourceId,
          from,
          to: { x: clientX - rect.left, y: clientY - rect.top },
          targetId: targetId === sourceId ? null : targetId,
          valid,
        };
      };

      let current = read(event.clientX, event.clientY);
      setDraft(current);

      const finish = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", finish);
        window.removeEventListener("keydown", onKey);
        root.style.cursor = previousCursor;
        cleanupRef.current = null;
        setDraft(null);
      };
      cleanupRef.current = finish;
      const onMove = (moveEvent: PointerEvent) => {
        current = read(moveEvent.clientX, moveEvent.clientY);
        setDraft(current);
      };
      const onKey = (keyEvent: KeyboardEvent) => {
        if (keyEvent.key === "Escape") finish();
      };
      const onUp = () => {
        const { targetId, valid } = current;
        finish();
        if (!targetId) return;
        const source = byId.get(sourceId);
        const target = byId.get(targetId);
        if (!source || !target) return;
        if (!valid) {
          if (!target.blockedBy.includes(sourceId)) {
            toast.error(t("tasks:milestones.dependencyLoop"));
          }
          return;
        }
        const before = target.blockedBy;
        const after = [...before, source.id];
        const names = { from: source.name, to: target.name };
        const save = (blockedBy: string[]) =>
          updateMilestone({ id: target.id, projectId, blockedBy });
        save(after)
          .then(() => {
            timelineHistory.record({
              label: t("tasks:milestones.history.dependency", names),
              undo: () => save(before),
              redo: () => save(after),
            });
            toast.success(t("tasks:milestones.dependencyAdded", names), {
              action: undoAction(t),
            });
          })
          .catch((error) =>
            toast.error(errorMessage(error, t("tasks:milestones.saveError"))),
          );
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", finish);
      window.addEventListener("keydown", onKey);
    },
    [bars, layerRef, milestones, projectId, t, updateMilestone],
  );

  return { draft, start };
}

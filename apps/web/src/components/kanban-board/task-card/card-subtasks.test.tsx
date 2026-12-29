import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { useBoardSubtasksStore } from "@/store/board-subtasks";
import useBulkSelectionStore from "@/store/bulk-selection";
import type Task from "@/types/task";
import { CardSubtasks } from "./card-subtasks";
import { SubtasksToggle } from "./subtasks-toggle";

const navigate = vi.hoisted(() => vi.fn());
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/components/task/sections/use-project-slugs", () => ({
  useProjectSlugs: () => (_projectId: string, number: number) =>
    `INS-${number}`,
}));
vi.mock(
  "@/hooks/queries/workspace-users/use-get-active-workspace-users",
  () => ({ useGetActiveWorkspaceUsers: () => ({}) }),
);

const child = (id: string, number: number, projectId = "project") => ({
  id,
  title: `Child ${number}`,
  status: "to-do",
  isCompleted: false,
  priority: null,
  number,
  projectId,
  userId: null,
  assigneeName: null,
});
vi.mock("@/hooks/queries/task-relation/use-get-task-relations", () => ({
  default: () => ({
    isLoading: false,
    data: [
      {
        id: "r1",
        relationType: "subtask",
        sourceTaskId: "parent",
        targetTaskId: "c1",
        targetTask: child("c1", 1),
      },
      {
        id: "r2",
        relationType: "subtask",
        sourceTaskId: "parent",
        targetTaskId: "c2",
        targetTask: child("c2", 2, "elsewhere"),
      },
      {
        id: "r3",
        relationType: "blocks",
        sourceTaskId: "parent",
        targetTaskId: "c3",
        targetTask: child("c3", 3),
      },
      {
        id: "r4",
        relationType: "subtask",
        sourceTaskId: "grandparent",
        targetTaskId: "parent",
        targetTask: child("parent", 9),
      },
    ],
  }),
}));

const parent = {
  id: "parent",
  projectId: "project",
  title: "Parent",
  subtaskCounts: { completed: 0, total: 2 },
} as Task;

beforeEach(() => {
  useBulkSelectionStore.setState(useBulkSelectionStore.getInitialState());
  useBoardSubtasksStore.setState(useBoardSubtasksStore.getInitialState());
  navigate.mockClear();
});
afterEach(cleanup);

it("lists only the card's own subtasks and opens one without touching the card", () => {
  const onCardClick = vi.fn();
  render(
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- stands in for the draggable card
    <div onClick={onCardClick} onMouseDown={onCardClick}>
      <CardSubtasks task={parent} workspaceId="workspace" />
    </div>,
  );

  expect(screen.getByText("Child 1")).toBeTruthy();
  expect(screen.getByText("Child 2")).toBeTruthy();
  expect(screen.queryByText("Child 3")).toBeNull();
  expect(screen.queryByText("Child 9")).toBeNull();

  fireEvent.mouseDown(screen.getByText("Child 1"));
  fireEvent.click(screen.getByText("Child 1"));

  expect(navigate).toHaveBeenCalledWith({ to: ".", search: { taskId: "c1" } });
  expect(onCardClick).not.toHaveBeenCalled();
});

it("selects a subtask for bulk actions, but not one from another project", () => {
  render(<CardSubtasks task={parent} workspaceId="workspace" />);

  const toggles = screen.getAllByRole("button", {
    name: "tasks:bulk.toggleSelection",
  });
  expect(toggles).toHaveLength(1);
  fireEvent.click(toggles[0]);

  expect(useBulkSelectionStore.getState().selectedTaskIds).toEqual(
    new Set(["c1"]),
  );
});

it("unfolds one card at a time from the progress chip", () => {
  render(
    <>
      <SubtasksToggle task={parent} />
      <SubtasksToggle task={{ ...parent, id: "other" }} />
      <SubtasksToggle
        task={{ ...parent, id: "leaf", subtaskCounts: undefined }}
      />
    </>,
  );
  const [first, second, ...rest] = screen.getAllByRole("button");
  expect(rest).toHaveLength(0);

  fireEvent.click(first);
  expect(first.getAttribute("aria-expanded")).toBe("true");

  fireEvent.click(second);
  expect(first.getAttribute("aria-expanded")).toBe("false");
  expect(second.getAttribute("aria-expanded")).toBe("true");
});

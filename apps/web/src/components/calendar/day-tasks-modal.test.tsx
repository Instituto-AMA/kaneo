import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { DayTasksModal } from "./day-tasks-modal";

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-i18next")>()),
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.count !== undefined ? `${key}:${options.count}` : key,
  }),
}));

vi.mock("@/lib/format", () => ({
  formatDate: () => "Thursday, December 3, 2026",
  formatDateShort: () => "Dec 3",
}));

vi.mock("@/hooks/queries/milestone/use-get-milestones", () => ({
  default: () => ({
    data: [{ id: "ms-1", name: "Launch Milestone" }],
  }),
}));

vi.mock("@/hooks/queries/cycle/use-get-project-cycles", () => ({
  default: () => ({
    data: {
      settings: { enabled: true },
      cycles: [
        {
          id: "cyc-1",
          number: 2,
          name: "Cycle 2",
          startsOn: "2026-12-01",
          endsOn: "2026-12-14",
          status: "current",
          isOff: false,
        },
      ],
    },
  }),
}));

afterEach(cleanup);

describe("DayTasksModal", () => {
  it("renders day tasks with rich metadata, filters by status tab, and opens clicked task", () => {
    const onOpenTask = vi.fn();
    const onClose = vi.fn();
    const day = new Date(2026, 11, 3);

    render(
      <DayTasksModal
        day={day}
        projectId="proj-1"
        projectSlug="KAN"
        columns={[
          {
            id: "in-progress",
            slug: "in-progress",
            name: "In Progress",
            isFinal: false,
          },
          { id: "done", slug: "done", name: "Done", isFinal: true },
        ]}
        tasks={[
          {
            id: "t-open",
            title: "Build modern calendar modal",
            number: 10,
            status: "in-progress",
            priority: "high",
            milestoneId: "ms-1",
            cycleId: "cyc-1",
            estimate: 5,
            assigneeName: "Ada Lovelace",
            labels: [
              {
                id: "l1",
                name: "UI",
                color: "blue",
              },
            ],
            scheduleStart: day,
            scheduleEnd: day,
          },
          {
            id: "t-done",
            title: "Completed setup",
            number: 11,
            status: "done",
            scheduleStart: day,
            scheduleEnd: day,
          },
        ]}
        onClose={onClose}
        onSelectDay={vi.fn()}
        onOpenTask={onOpenTask}
      />,
    );

    expect(screen.getByText("Thursday, December 3, 2026")).toBeInTheDocument();
    expect(screen.getByText("KAN-10")).toBeInTheDocument();
    expect(screen.getByText("Build modern calendar modal")).toBeInTheDocument();
    expect(screen.getByText("Launch Milestone")).toBeInTheDocument();
    expect(screen.getByText("Cycle 2")).toBeInTheDocument();
    expect(screen.getByText("UI")).toBeInTheDocument();
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /filterDone/ }));
    expect(
      screen.queryByText("Build modern calendar modal"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Completed setup")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Completed setup"));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onOpenTask).toHaveBeenCalledWith("t-done");
  });
});

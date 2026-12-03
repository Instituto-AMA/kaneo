import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import MonthGrid from "./month-grid";

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-i18next")>()),
  useTranslation: () => ({
    t: (key: string, options?: { count?: number; date?: string }) => {
      if (key === "tasks:calendar.dayTaskCount")
        return `${options?.count} tasks`;
      if (key === "tasks:calendar.dayTasksAriaLabel")
        return `Show all tasks for ${options?.date}`;
      return key;
    },
  }),
}));

afterEach(() => cleanup());

const week = Array.from(
  { length: 7 },
  (_, index) => new Date(2026, 7, 2 + index),
);

const tasks = Array.from({ length: 18 }, (_, index) => ({
  id: `task-${index}`,
  title: `Task ${index}`,
  number: index,
  status: index === 0 ? "done" : index === 1 ? "in-progress" : "to-do",
  scheduleStart: week[0],
  scheduleEnd: week[0],
}));

describe("MonthGrid per-day dot calendar", () => {
  it("renders per-day colored dots with task count badge and caps visible dots cleanly", () => {
    render(
      <MonthGrid
        weeks={[week]}
        tasks={tasks}
        visibleMonth={week[0]}
        finalSlugs={new Set(["done"])}
        onSelectDay={vi.fn()}
      />,
    );

    const sunday = screen.getByTestId("calendar-day-2026-08-02");
    expect(within(sunday).getByText("18")).toBeInTheDocument();
    expect(sunday.querySelectorAll("[data-calendar-dot]")).toHaveLength(14);
    expect(within(sunday).getByText("+4")).toBeInTheDocument();
  });

  it("places dots on every covered day for multi-day tasks without overflowing week rows", () => {
    const spanning = [
      {
        id: "spanning",
        title: "Multi-day",
        number: 200,
        status: "in-progress",
        scheduleStart: week[1],
        scheduleEnd: week[3],
      },
    ];
    render(
      <MonthGrid
        weeks={[week]}
        tasks={spanning}
        visibleMonth={week[0]}
        onSelectDay={vi.fn()}
      />,
    );

    expect(
      screen
        .getByTestId("calendar-day-2026-08-03")
        .querySelectorAll("[data-calendar-dot]"),
    ).toHaveLength(1);
    expect(
      screen
        .getByTestId("calendar-day-2026-08-04")
        .querySelectorAll("[data-calendar-dot]"),
    ).toHaveLength(1);
    expect(
      screen
        .getByTestId("calendar-day-2026-08-05")
        .querySelectorAll("[data-calendar-dot]"),
    ).toHaveLength(1);
    expect(
      screen
        .getByTestId("calendar-day-2026-08-06")
        .querySelectorAll("[data-calendar-dot]"),
    ).toHaveLength(0);
  });

  it("calls onSelectDay with the clicked date so the day modal opens", () => {
    const onSelectDay = vi.fn();
    render(
      <MonthGrid
        weeks={[week]}
        tasks={tasks}
        visibleMonth={week[0]}
        onSelectDay={onSelectDay}
      />,
    );

    fireEvent.click(screen.getByTestId("calendar-day-2026-08-02"));
    expect(onSelectDay).toHaveBeenCalledWith(week[0]);
  });
});

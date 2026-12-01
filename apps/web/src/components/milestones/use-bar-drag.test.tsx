import { act, cleanup, renderHook } from "@testing-library/react";
import type { KeyboardEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import type { TimelineRange } from "@/components/timeline/timeline-scale";
import { useBarDrag } from "./use-bar-drag";

afterEach(cleanup);

const range = { days: 60 } as TimelineRange;
const initial = {
  start: new Date(2026, 0, 10),
  end: new Date(2026, 0, 20),
};

function key(name: string, shiftKey = false) {
  return {
    key: name,
    shiftKey,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
  } as unknown as KeyboardEvent<HTMLElement>;
}

function setup() {
  const onCommit = vi.fn().mockResolvedValue(undefined);
  const hook = renderHook(() =>
    useBarDrag({ range, zoom: "month", initial, onCommit }),
  );
  return { hook, onCommit };
}

describe("useBarDrag keyboard", () => {
  it("moves the whole bar by a day per arrow and a week with Shift, then saves on Enter", () => {
    const { hook, onCommit } = setup();

    act(() => hook.result.current.nudge("move", key("ArrowRight")));
    act(() => hook.result.current.nudge("move", key("ArrowRight", true)));
    expect(hook.result.current.preview).toEqual({
      start: new Date(2026, 0, 18),
      end: new Date(2026, 0, 28),
    });
    expect(onCommit).not.toHaveBeenCalled();

    act(() => hook.result.current.nudge("move", key("Enter")));
    expect(onCommit).toHaveBeenCalledWith({
      start: new Date(2026, 0, 18),
      end: new Date(2026, 0, 28),
    });
  });

  it("resizes one edge without crossing the other", () => {
    const { hook, onCommit } = setup();

    for (let index = 0; index < 3; index += 1)
      act(() => hook.result.current.nudge("start", key("ArrowRight", true)));
    expect(hook.result.current.preview).toEqual({
      start: initial.end,
      end: initial.end,
    });

    act(() => hook.result.current.endNudge());
    expect(onCommit).toHaveBeenCalledWith({
      start: initial.end,
      end: initial.end,
    });
  });

  it("drops the change on Escape and saves nothing when the dates are unchanged", () => {
    const { hook, onCommit } = setup();

    act(() => hook.result.current.nudge("end", key("ArrowLeft")));
    act(() => hook.result.current.nudge("end", key("Escape")));
    expect(hook.result.current.preview).toBeNull();

    act(() => hook.result.current.nudge("end", key("ArrowLeft")));
    act(() => hook.result.current.nudge("end", key("ArrowRight")));
    act(() => hook.result.current.endNudge());
    expect(hook.result.current.preview).toBeNull();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("leaves other keys alone", () => {
    const { hook } = setup();
    const tab = key("Tab");

    act(() => hook.result.current.nudge("move", tab));
    expect(tab.preventDefault).not.toHaveBeenCalled();
    expect(hook.result.current.preview).toBeNull();
  });
});

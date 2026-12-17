import { describe, expect, it } from "vite-plus/test";
import { createHistory, type HistoryEntry } from "./undo-history";

function counter() {
  const state = { value: 0 };
  const change = (from: number, to: number): HistoryEntry => {
    state.value = to;
    return {
      label: `${from}->${to}`,
      undo: async () => {
        state.value = from;
      },
      redo: async () => {
        state.value = to;
      },
    };
  };
  return { state, change };
}

describe("createHistory", () => {
  it("undoes the latest change first, then the one before", async () => {
    const history = createHistory();
    const { state, change } = counter();
    history.record(change(0, 1));
    history.record(change(1, 2));

    expect((await history.undo()).status).toBe("done");
    expect(state.value).toBe(1);
    expect((await history.undo()).status).toBe("done");
    expect(state.value).toBe(0);
    expect((await history.undo()).status).toBe("empty");
  });

  it("redoes what was undone, in order", async () => {
    const history = createHistory();
    const { state, change } = counter();
    history.record(change(0, 1));
    history.record(change(1, 2));
    await history.undo();
    await history.undo();

    await history.redo();
    expect(state.value).toBe(1);
    await history.redo();
    expect(state.value).toBe(2);
    expect((await history.redo()).status).toBe("empty");
  });

  it("drops the redo stack when a new change is made", async () => {
    const history = createHistory();
    const { change } = counter();
    history.record(change(0, 1));
    await history.undo();
    history.record(change(0, 5));
    expect((await history.redo()).status).toBe("empty");
  });

  it("keeps a step that failed so it can be tried again", async () => {
    const history = createHistory();
    let fail = true;
    history.record({
      label: "flaky",
      undo: async () => {
        if (fail) throw new Error("offline");
      },
      redo: async () => {},
    });

    expect((await history.undo()).status).toBe("failed");
    fail = false;
    expect((await history.undo()).status).toBe("done");
  });

  it("ignores a press while a step is still saving", async () => {
    const history = createHistory();
    let release = () => {};
    history.record({
      label: "slow",
      undo: () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
      redo: async () => {},
    });

    const first = history.undo();
    expect((await history.undo()).status).toBe("busy");
    release();
    expect((await first).status).toBe("done");
  });

  it("forgets the oldest changes past its limit", async () => {
    const history = createHistory(2);
    const { change } = counter();
    history.record(change(0, 1));
    history.record(change(1, 2));
    history.record(change(2, 3));
    await history.undo();
    await history.undo();
    expect((await history.undo()).status).toBe("empty");
  });

  it("clears both undo and redo stacks", async () => {
    const history = createHistory();
    const { change } = counter();
    history.record(change(0, 1));
    history.record(change(1, 2));
    await history.undo();
    history.clear();
    expect((await history.undo()).status).toBe("empty");
    expect((await history.redo()).status).toBe("empty");
  });
});

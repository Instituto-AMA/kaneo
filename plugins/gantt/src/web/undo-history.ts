// A copy of apps/web/src/lib/undo-history.ts: plugins build on their own and
// cannot import the app.
/** One change that can be taken back and put again. */
export type HistoryEntry = {
  /** What changed, for the message shown after undoing it. */
  label: string;
  undo: () => Promise<unknown>;
  redo: () => Promise<unknown>;
};

export type HistoryStep =
  | { status: "done"; entry: HistoryEntry }
  | { status: "failed"; entry: HistoryEntry }
  | { status: "empty" }
  /** Another undo or redo is still saving. */
  | { status: "busy" };

/**
 * An undo and redo stack. A new change clears what could be redone. A step
 * that fails to save stays where it was, so pressing again retries it, and
 * presses while one is saving are ignored rather than queued.
 */
export function createHistory(limit = 50) {
  let past: HistoryEntry[] = [];
  let future: HistoryEntry[] = [];
  let busy = false;

  const step = async (
    from: () => HistoryEntry[],
    setFrom: (list: HistoryEntry[]) => void,
    to: () => HistoryEntry[],
    setTo: (list: HistoryEntry[]) => void,
    run: (entry: HistoryEntry) => Promise<unknown>,
  ): Promise<HistoryStep> => {
    if (busy) return { status: "busy" };
    const entry = from().at(-1);
    if (!entry) return { status: "empty" };
    busy = true;
    try {
      await run(entry);
      setFrom(from().slice(0, -1));
      setTo([...to(), entry]);
      return { status: "done", entry };
    } catch {
      return { status: "failed", entry };
    } finally {
      busy = false;
    }
  };

  return {
    record(entry: HistoryEntry) {
      past = [...past, entry].slice(-limit);
      future = [];
    },
    undo: () =>
      step(
        () => past,
        (list) => {
          past = list;
        },
        () => future,
        (list) => {
          future = list;
        },
        (entry) => entry.undo(),
      ),
    redo: () =>
      step(
        () => future,
        (list) => {
          future = list;
        },
        () => past,
        (list) => {
          past = list;
        },
        (entry) => entry.redo(),
      ),
  };
}

export type History = ReturnType<typeof createHistory>;

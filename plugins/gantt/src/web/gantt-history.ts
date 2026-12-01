import { createHistory } from "./undo-history.js";

/** Task dates changed by dragging on the Gantt, so Ctrl+Z can take them back. */
export const ganttHistory = createHistory();

import type { Messages } from "./en-US.js";

export const ukUA = {
  view: {
    title: "Ґант",
  },
  status: {
    planned: "Заплановано",
  },
  title: "Часова шкала Ґанта",
  jumpToToday: "Jump to today",
  hideTasks: "Сховати завдання",
  showTasks: "Показати завдання",
  noTasks: "Немає запланованих завдань",
  noTasksSubtitle:
    "Додайте дату початку, дату завершення або обидві до завдань, щоб розмістити їх на часовій шкалі проєкту.",
  noTasksFound: "Завдання не знайдено",
  noMatches: "Немає завдань, що відповідають пошуку чи фільтрам.",
  taskHeader: "Завдання",
  updateDatesError: "Не вдалося оновити дати завдання",
  resizeStart: "Змінити дату початку",
  resizeDue: "Змінити дату завершення",
  taskAriaLabel: "{{title}}: відкрити або перетягнути для переміщення",
  previousPeriod: "Previous period",
  nextPeriod: "Next period",
  periodStart: "Timeline start date",
  showTaskDates: "Show task dates",
  datesUndone: "Undid the date change of {{title}}",
  datesRedone: "Redid the date change of {{title}}",
  undoError: "Couldn't undo the date change",
  redoError: "Couldn't redo the date change",
  zoomLabel: "Zoom",
  zoomCompact: "Compact",
  zoomNormal: "Standard",
  zoomWide: "Detailed",
} satisfies Messages;

import type { Messages } from "./en-US.js";

export const deDE = {
  view: {
    title: "Gantt",
  },
  status: {
    planned: "Geplant",
  },
  title: "Gantt-Zeitachse",
  jumpToToday: "Zu heute springen",
  hideTasks: "Aufgaben ausblenden",
  showTasks: "Aufgaben anzeigen",
  noTasks: "Keine geplanten Aufgaben",
  noTasksSubtitle:
    "Füge Aufgaben ein Startdatum, ein Fälligkeitsdatum oder beides hinzu, um sie auf der Projektzeitleiste zu platzieren.",
  noTasksFound: "Keine Aufgaben gefunden",
  noMatches: "Keine Aufgaben passen zu deiner Suche oder deinen Filtern.",
  taskHeader: "Aufgabe",
  updateDatesError: "Aufgabendaten konnten nicht aktualisiert werden",
  resizeStart: "Startdatum anpassen",
  resizeDue: "Fälligkeitsdatum anpassen",
  taskAriaLabel: "{{title}}: öffnen oder ziehen zum Verschieben",
  previousPeriod: "Vorheriger Zeitraum",
  nextPeriod: "Nächster Zeitraum",
  periodStart: "Startdatum der Zeitleiste",
  showTaskDates: "Aufgabendaten anzeigen",
  datesUndone: "Undid the date change of {{title}}",
  datesRedone: "Redid the date change of {{title}}",
  undoError: "Couldn't undo the date change",
  redoError: "Couldn't redo the date change",
  zoomLabel: "Zoom",
  zoomCompact: "Kompakt",
  zoomNormal: "Standard",
  zoomWide: "Detailliert",
} satisfies Messages;

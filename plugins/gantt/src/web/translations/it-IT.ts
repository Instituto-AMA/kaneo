import type { Messages } from "./en-US.js";

export const itIT = {
  view: {
    title: "Gantt",
  },
  status: {
    planned: "Pianificato",
  },
  title: "Cronologia Gantt",
  jumpToToday: "Jump to today",
  hideTasks: "Nascondi attività",
  showTasks: "Mostra attività",
  noTasks: "Nessuna attività programmata",
  noTasksSubtitle:
    "Aggiungi una data di inizio, scadenza, o entrambe alle attività per posizionarle sulla cronologia del progetto.",
  noTasksFound: "Nessuna attività trovata",
  noMatches: "Nessuna attività corrisponde alla tua ricerca o ai tuoi filtri.",
  taskHeader: "Attività",
  updateDatesError: "Aggiornamento date attività fallito",
  resizeStart: "Ridimensiona data inizio",
  resizeDue: "Ridimensiona data scadenza",
  taskAriaLabel: "{{title}}: apri o trascina per spostare",
  previousPeriod: "Previous period",
  nextPeriod: "Next period",
  periodStart: "Timeline start date",
  showTaskDates: "Show task dates",
  datesUndone: "Undid the date change of {{title}}",
  datesRedone: "Redid the date change of {{title}}",
  undoError: "Couldn't undo the date change",
  redoError: "Couldn't redo the date change",
  zoomLabel: "Zoom",
  zoomCompact: "Compatto",
  zoomNormal: "Standard",
  zoomWide: "Dettagliato",
} satisfies Messages;

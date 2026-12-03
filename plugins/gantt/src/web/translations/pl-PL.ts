import type { Messages } from "./en-US.js";

export const plPL = {
  view: {
    title: "Wykres Gantta",
  },
  status: {
    planned: "Zaplanowane",
  },
  title: "Oś czasu Gantta",
  jumpToToday: "Przejdź do dzisiaj",
  hideTasks: "Ukryj zadania",
  showTasks: "Pokaż zadania",
  noTasks: "Brak zaplanowanych zadań",
  noTasksSubtitle:
    "Dodaj datę rozpoczęcia, termin lub obie daty, aby umieścić zadania na osi czasu projektu.",
  noTasksFound: "Nie znaleziono zadań",
  noMatches: "Żadne zadanie nie pasuje do wyszukiwania ani filtrów.",
  taskHeader: "Zadanie",
  updateDatesError: "Nie udało się zaktualizować dat zadania",
  resizeStart: "Zmień rozmiar daty rozpoczęcia",
  resizeDue: "Zmień rozmiar terminu",
  taskAriaLabel: "{{title}}: otwórz lub przeciągnij, aby przenieść",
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

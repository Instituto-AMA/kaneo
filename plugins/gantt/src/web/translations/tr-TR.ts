import type { Messages } from "./en-US.js";

export const trTR = {
  view: {
    title: "Gantt",
  },
  status: {
    planned: "Planlandı",
  },
  title: "Gantt Zaman Çizelgesi",
  jumpToToday: "Jump to today",
  hideTasks: "Talepleri gizle",
  showTasks: "Talepleri göster",
  noTasks: "Zamanlanmış talep yok",
  noTasksSubtitle:
    "Talepleri proje zaman çizelgesine yerleştirmek için başlangıç tarihi, bitiş tarihi veya her ikisini ekleyin.",
  noTasksFound: "Talep bulunamadı",
  noMatches: "Aramanızla veya filtrelerinizle eşleşen görev yok.",
  taskHeader: "Talep",
  updateDatesError: "Talep tarihleri güncellenemedi",
  resizeStart: "Başlangıç tarihini yeniden boyutlandır",
  resizeDue: "Bitiş tarihini yeniden boyutlandır",
  taskAriaLabel: "{{title}}: açmak veya taşımak için sürükleyin",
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

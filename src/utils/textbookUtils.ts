import type { ProgressData, TaskItem, TextbookWeek } from "../types";

const WEEK_SCHEDULE_BOUNDS: Array<{ weekNumber: number; start: string; end: string }> = [
  { weekNumber: 1, start: "2026-12-07", end: "2026-12-13" },
  { weekNumber: 2, start: "2026-12-14", end: "2026-12-20" },
  { weekNumber: 3, start: "2026-12-21", end: "2026-12-27" },
  { weekNumber: 4, start: "2026-12-28", end: "2027-01-03" },
  { weekNumber: 5, start: "2027-01-04", end: "2027-01-10" },
  { weekNumber: 6, start: "2027-01-11", end: "2027-01-17" },
  { weekNumber: 7, start: "2027-01-18", end: "2027-01-25" },
];

function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getRecommendedWeekNumber(now: Date = new Date()): number {
  const iso = toLocalIsoDate(now);
  if (iso <= WEEK_SCHEDULE_BOUNDS[0].start) return 1;
  for (const w of WEEK_SCHEDULE_BOUNDS) {
    if (iso >= w.start && iso <= w.end) return w.weekNumber;
  }
  return 7;
}

export function getDaysUntilTour1(now: Date = new Date()): number {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const tour1Date = new Date(2027, 0, 23).getTime(); // 23 Jan 2027
  return Math.ceil((tour1Date - startOfToday) / (1000 * 60 * 60 * 24));
}

export function formatMinutesAsHours(minutes: number): string {
  const hrs = minutes / 60;
  return `${hrs.toFixed(1).replace(".0", "")} ч`;
}

export interface WeekProgressStats {
  coreTotal: number;
  coreSolved: number;
  coreSolvedMinutes: number;
  bonusTotal: number;
  bonusSolved: number;
  bonusSolvedMinutes: number;
  checklistTotal: number;
  checklistDone: number;
  activeTotalTasks: number;
  activeSolvedTasks: number;
  pct: number;
}

export function computeWeekStats(
  week: TextbookWeek,
  progress: ProgressData,
  taskById: Record<string, TaskItem>,
  includeBonus: boolean
): WeekProgressStats {
  const isSolved = (tid: string) => (progress.tasks[tid]?.status ?? "unsolved") === "solved";

  let coreSolved = 0;
  let coreSolvedMinutes = 0;
  for (const tid of week.coreTaskIds) {
    if (isSolved(tid)) {
      coreSolved++;
      coreSolvedMinutes += taskById[tid]?.estimated_minutes ?? 0;
    }
  }

  let bonusSolved = 0;
  let bonusSolvedMinutes = 0;
  for (const tid of week.bonusTaskIds) {
    if (isSolved(tid)) {
      bonusSolved++;
      bonusSolvedMinutes += taskById[tid]?.estimated_minutes ?? 0;
    }
  }

  const checklistTotal = week.pitfallsChecklist.length;
  const checklistDone = week.pitfallsChecklist.filter(
    (item) => Boolean(progress.textbookChecklist?.[item.id]?.checked)
  ).length;

  const activeTotalTasks = week.coreTaskIds.length + (includeBonus ? week.bonusTaskIds.length : 0);
  const activeSolvedTasks = coreSolved + (includeBonus ? bonusSolved : 0);

  const totalUnits = activeTotalTasks + checklistTotal;
  const doneUnits = activeSolvedTasks + checklistDone;
  const pct = totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0;

  return {
    coreTotal: week.coreTaskIds.length,
    coreSolved,
    coreSolvedMinutes,
    bonusTotal: week.bonusTaskIds.length,
    bonusSolved,
    bonusSolvedMinutes,
    checklistTotal,
    checklistDone,
    activeTotalTasks,
    activeSolvedTasks,
    pct,
  };
}

export interface TocHeading {
  index: number;
  level: 2 | 3;
  title: string;
}

export function extractMarkdownToc(markdown: string): TocHeading[] {
  const lines = markdown.split(/\r?\n/);
  const result: TocHeading[] = [];
  let inFence = false;
  let idx = 0;

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (trimmed.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = trimmed.match(/^(#{2,3})\s+(.+)$/);
    if (match) {
      const level = match[1].length as 2 | 3;
      const cleanTitle = match[2].replace(/`/g, "").replace(/\$/g, "").trim();
      result.push({ index: idx, level, title: cleanTitle });
      idx++;
    }
  }
  return result;
}

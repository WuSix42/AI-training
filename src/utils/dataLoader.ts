import type {
  RoadmapData,
  RoadmapLesson,
  RoadmapModule,
  TaskItem,
  TextbookData,
} from "../types";

export interface DatasetBundle {
  tasks: TaskItem[];
  roadmap: RoadmapData;
  textbook: TextbookData;
  taskById: Record<string, TaskItem>;
  moduleByTaskId: Record<string, RoadmapModule>;
  lessonByTaskId: Record<string, RoadmapLesson>;
  roadmapOrderIds: string[];
  searchableTextById: Record<string, string>;
}

let cachedPromise: Promise<DatasetBundle> | null = null;

const theoryLoaders = import.meta.glob("../data/theory/*.md", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

const textbookLoaders = import.meta.glob("../data/textbook/*.md", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

const theoryCache: Record<string, string> = {};
const textbookCache: Record<string, string> = {};

export function loadDataset(): Promise<DatasetBundle> {
  if (!cachedPromise) {
    cachedPromise = Promise.all([
      import("../data/tasks.json").then((m) => m.default as TaskItem[]),
      import("../data/roadmap.json").then((m) => m.default as RoadmapData),
      import("../data/textbook.json").then((m) => m.default as TextbookData),
    ]).then(([tasks, roadmap, textbook]) => {
      const taskById: Record<string, TaskItem> = {};
      const searchableTextById: Record<string, string> = {};
      for (const t of tasks) {
        taskById[t.id] = t;
        searchableTextById[t.id] = [
          t.title,
          t.source.org,
          t.source.program ?? "",
          t.source.year ?? "",
          t.domain,
          ...t.topics,
          t.statement_md.slice(0, 1200),
        ]
          .join(" ")
          .toLowerCase();
      }

      const moduleByTaskId: Record<string, RoadmapModule> = {};
      const lessonByTaskId: Record<string, RoadmapLesson> = {};
      const roadmapOrderIds: string[] = [];

      const modulesSorted = [...roadmap.modules].sort((a, b) => a.order - b.order);
      for (const mod of modulesSorted) {
        const lessonsSorted = [...mod.lessons].sort((a, b) => a.order - b.order);
        for (const lesson of lessonsSorted) {
          for (const tid of lesson.task_ids) {
            roadmapOrderIds.push(tid);
            moduleByTaskId[tid] = mod;
            lessonByTaskId[tid] = lesson;
          }
        }
      }

      const weeksSorted = [...textbook.weeks].sort((a, b) => a.weekNumber - b.weekNumber);

      return {
        tasks,
        roadmap: { ...roadmap, modules: modulesSorted },
        textbook: { ...textbook, weeks: weeksSorted },
        taskById,
        moduleByTaskId,
        lessonByTaskId,
        roadmapOrderIds,
        searchableTextById,
      };
    });
  }
  return cachedPromise;
}

export async function loadLessonTheory(lessonId: string): Promise<string> {
  if (theoryCache[lessonId]) {
    return theoryCache[lessonId];
  }
  const key = `../data/theory/${lessonId}.md`;
  const loader = theoryLoaders[key];
  if (!loader) {
    return "Шпаргалка к этому уроку не найдена.";
  }
  const content = await loader();
  theoryCache[lessonId] = content;
  return content;
}

export async function loadTextbookChapter(weekId: string): Promise<string> {
  if (textbookCache[weekId]) {
    return textbookCache[weekId];
  }
  const key = `../data/textbook/${weekId}.md`;
  const loader = textbookLoaders[key];
  if (!loader) {
    return "Глава учебника для этой недели не найдена.";
  }
  const content = await loader();
  textbookCache[weekId] = content;
  return content;
}

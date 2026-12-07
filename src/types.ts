export type TaskKind =
  | "math_theory"
  | "math_short_answer"
  | "ml_coding"
  | "ml_competition"
  | "data_analysis"
  | "notebook_lab"
  | "online_contest";

export type TaskDomain =
  | "math_for_ai"
  | "tabular_ml"
  | "nlp"
  | "cv"
  | "recsys"
  | "audio"
  | "clustering"
  | "time_series"
  | "general_ml";

export type SourceOrg = "ВсОШ ИИ" | "ВсОИИ" | "НТО" | "СПбГУ" | "Т-Поколение" | "Внешний контест";

export type TaskStatus = "unsolved" | "in_progress" | "solved" | "review";

export type LearningTrackKey = "math" | "ml_coding" | "practice";

export interface TaskImageAsset {
  path: string;
  caption: string | null;
}

export interface TaskDatasetAsset {
  name: string;
  local_path: string | null;
  external_url: string | null;
  description: string | null;
}

export interface TaskResource {
  label: string;
  url: string;
  kind: "dataset_download" | "contest" | "external_dataset" | "notebook";
}

export interface AnswerSubquestion {
  key: string;
  prompt_md: string;
  expected: string | number | null;
  tolerance: number | null;
}

export interface TaskItem {
  id: string;
  kind: "problem" | "contest_link";
  title: string;
  source: {
    org: SourceOrg;
    program: string | null;
    year: string | null;
    stage: string;
    track: string | null;
    file_ref: string;
    page_or_cell_ref: string | null;
    external_url: string | null;
  };
  task_kind: TaskKind;
  domain: TaskDomain;
  topics: string[];
  difficulty_tier: "base" | "regional" | "final";
  difficulty_score: 1 | 2 | 3 | 4 | 5;
  difficulty_reason: string;
  difficulty_estimated_from_url?: boolean;
  is_mock_exam: boolean;
  estimated_minutes: number | null;
  statement_md: string;
  local_files?: string[];
  resources?: TaskResource[];
  missing_dataset_note?: string | null;
  assets: {
    images: TaskImageAsset[];
    datasets: TaskDatasetAsset[];
    notebook_ref: string | null;
    starter_code: string | null;
  };
  answer_spec: {
    type: string;
    expected: string | number | Record<string, string | number> | null;
    tolerance: number | null;
    unit: string | null;
    metric_name: string | null;
    subquestions: AnswerSubquestion[] | null;
  };
  hints: string[];
  solution: {
    has_official_solution: boolean;
    solution_md: string | null;
    editorial_code: string | null;
    rubric_md: string | null;
    solution_source_ref: string | null;
  };
  prerequisites: string[];
  needs_review: boolean;
  review_notes: string | null;
  needs_manual_title?: boolean;
}

export interface RoadmapLesson {
  id: string;
  order: number;
  title: string;
  summary: string;
  theory_path: string;
  estimated_minutes: number;
  spoiler_warning: string | null;
  task_ids: string[];
}

export interface RoadmapModule {
  id: string;
  order: number;
  title: string;
  goal: string;
  lessons: RoadmapLesson[];
}

export interface RoadmapData {
  version: string;
  target_profile: {
    grade: number;
    math_background: string;
    goal: string;
  };
  total_modules: number;
  total_lessons: number;
  total_tasks: number;
  modules: RoadmapModule[];
}

export interface TaskProgressRecord {
  status: TaskStatus;
  note: string;
  customTitle?: string;
  updatedAt: string;
}

export interface TextbookChecklistProgress {
  checked: boolean;
  updatedAt: string;
}

export interface TextbookResource {
  title: string;
  source: string;
  url: string;
  purpose: string;
  minutes: number;
}

export interface TextbookChecklistItem {
  id: string;
  text: string;
}

export interface BetweenToursTactics {
  date: string;
  title: string;
  lightReviewMinutes: number;
  summary: string;
  lightReviewPlan: string[];
  submissionChecklist: string[];
  tour2First45MinutesRule: string;
}

export interface TextbookWeek {
  id: string;
  weekNumber: number;
  dateRange: string;
  title: string;
  subtitle: string;
  goal: string;
  examFocus: string;
  theoryMinutes: number;
  coreTasksMinutes: number;
  coreMinutes: number;
  bonusMinutes: number;
  theoryPath: string;
  coreTaskIds: string[];
  bonusTaskIds: string[];
  externalResources: TextbookResource[];
  pitfallsChecklist: TextbookChecklistItem[];
  betweenToursTactics?: BetweenToursTactics;
}

export interface TextbookData {
  version: string;
  title: string;
  subtitle: string;
  goal: string;
  examDates: {
    tour1: string;
    betweenTours: string;
    tour2: string;
    durationMinutesPerTour: number;
    summary: string;
  };
  weeklyBudget: {
    label: string;
    coreMinutesRange: [number, number];
    bonusMinutesRange: [number, number];
  };
  rhythmAdvice: string;
  officialRequirements2627: {
    sourceDocument: string;
    format: string;
    platform: string;
    languageAndLibraries: string;
    submissionRules: string;
  };
  weeks: TextbookWeek[];
}

export interface ProgressData {
  schemaVersion: 1;
  lastSyncedAt: string | null;
  tasks: Record<string, TaskProgressRecord>;
  textbookChecklist?: Record<string, TextbookChecklistProgress>;
}

export type SyncStatus = "local" | "syncing" | "synced" | "error";

export function getLearningTrack(task: TaskItem): LearningTrackKey {
  if (task.task_kind === "math_theory" || task.task_kind === "math_short_answer") {
    return "math";
  }
  if (task.task_kind === "ml_coding") {
    return "ml_coding";
  }
  return "practice";
}

export const LEARNING_TRACK_LABELS: Record<LearningTrackKey, string> = {
  math: "Математика ИИ",
  ml_coding: "ML-кодинг",
  practice: "Практика и контесты",
};

export const STATUS_LABELS: Record<TaskStatus, string> = {
  unsolved: "Не решено",
  in_progress: "В процессе",
  solved: "Решено",
  review: "Повторить",
};

export const TOPIC_LABELS: Record<string, string> = {
  "probability-and-stats": "Теория вероятностей и статистика",
  combinatorics: "Комбинаторика",
  "linear-algebra": "Линейная алгебра",
  "calculus-and-limits": "Матанализ и асимптотика",
  optimization: "Оптимизация и выпуклость",
  "information-theory": "Теория информации и энтропия",
  graphs: "Графы и сети",
  "tabular-ml": "Табличный ML и признаки",
  "classification-and-metrics": "Классификация и метрики",
  "gradient-boosting-and-trees": "Деревья и градиентный бустинг",
  clustering: "Кластеризация",
  nlp: "NLP и тексты",
  "llm-and-transformers": "LLM и трансформеры",
  "computer-vision": "Компьютерное зрение (CV)",
  "recsys-and-ranking": "RecSys и ранжирование",
  "time-series-and-audio": "Временные ряды и аудио",
  "validation-and-data-analysis": "EDA, валидация и утечки",
  "python-and-numpy": "Python и NumPy",
  "neural-networks": "Нейросети и Deep Learning",
  "scientific-ai": "Научный ИИ и моделирование",
};

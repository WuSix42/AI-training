import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  Flame,
  GraduationCap,
  List,
  ShieldAlert,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { TOPIC_LABELS } from "../types";
import { loadTextbookChapter } from "../utils/dataLoader";
import {
  computeWeekStats,
  extractMarkdownToc,
  formatMinutesAsHours,
  getDaysUntilTour1,
  getRecommendedWeekNumber,
} from "../utils/textbookUtils";
import { DifficultyBadge, ManualTitleBadge, StatusBadge, TrackBadge } from "../components/Badges";
import { InlineMathText } from "../components/InlineMathText";
import { MarkdownRenderer } from "../components/MarkdownRenderer";

type WeekTab = "tasks" | "theory" | "practice";

export const TextbookPage: React.FC = () => {
  const {
    dataset,
    progress,
    getTaskProgress,
    getEffectiveTitle,
    getChecklistChecked,
    toggleChecklistItem,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [includeBonus, setIncludeBonus] = useState<boolean>(() => {
    try {
      return localStorage.getItem("ai-olymp-textbook-bonus") === "1";
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState<WeekTab>("theory");
  const [showTips, setShowTips] = useState(false);
  const [chapterMd, setChapterMd] = useState<string>("");
  const [chapterLoading, setChapterLoading] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; alt?: string } | null>(null);
  const articleContainerRef = useRef<HTMLDivElement>(null);

  const recommendedWeekNum = useMemo(() => getRecommendedWeekNumber(), []);
  const daysToTour1 = useMemo(() => getDaysUntilTour1(), []);

  const weeks = dataset?.textbook.weeks ?? [];
  const requestedWeekParam = searchParams.get("week");
  const selectedWeek = useMemo(() => {
    if (!weeks.length) return null;
    if (requestedWeekParam) {
      const matched = weeks.find(
        (w) => w.id === requestedWeekParam || String(w.weekNumber) === requestedWeekParam
      );
      if (matched) return matched;
    }
    return weeks.find((w) => w.weekNumber === recommendedWeekNum) ?? weeks[0];
  }, [weeks, requestedWeekParam, recommendedWeekNum]);

  useEffect(() => {
    try {
      localStorage.setItem("ai-olymp-textbook-bonus", includeBonus ? "1" : "0");
    } catch {
      // ignore storage errors
    }
  }, [includeBonus]);

  useEffect(() => {
    if (!selectedWeek) return;
    let alive = true;
    setChapterLoading(true);
    loadTextbookChapter(selectedWeek.id)
      .then((md) => {
        if (!alive) return;
        setChapterMd(md);
        setChapterLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setChapterMd("Не удалось загрузить главу учебника.");
        setChapterLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [selectedWeek]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const overallStats = useMemo(() => {
    if (!dataset) return null;
    let totalCoreTasks = 0;
    let solvedCoreTasks = 0;
    let totalCoreTaskMinutes = 0;
    let solvedCoreMinutes = 0;
    let totalBonusTasks = 0;
    let solvedBonusTasks = 0;
    let totalChecklist = 0;
    let doneChecklist = 0;

    const perWeek = weeks.map((w) => {
      const ws = computeWeekStats(w, progress, dataset.taskById, includeBonus);
      totalCoreTasks += ws.coreTotal;
      solvedCoreTasks += ws.coreSolved;
      totalCoreTaskMinutes += w.coreTasksMinutes;
      solvedCoreMinutes += ws.coreSolvedMinutes;
      totalBonusTasks += ws.bonusTotal;
      solvedBonusTasks += ws.bonusSolved;
      totalChecklist += ws.checklistTotal;
      doneChecklist += ws.checklistDone;
      return { week: w, stats: ws };
    });

    const completedWeeks = perWeek.filter((p) => p.stats.pct === 100).length;
    const totalUnits =
      totalCoreTasks + (includeBonus ? totalBonusTasks : 0) + totalChecklist;
    const doneUnits =
      solvedCoreTasks + (includeBonus ? solvedBonusTasks : 0) + doneChecklist;

    return {
      perWeek,
      completedWeeks,
      totalCoreTasks,
      solvedCoreTasks,
      totalCoreTaskMinutes,
      solvedCoreMinutes,
      totalChecklist,
      doneChecklist,
      overallPct: totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0,
    };
  }, [dataset, weeks, progress, includeBonus]);

  const tocHeadings = useMemo(() => extractMarkdownToc(chapterMd), [chapterMd]);

  const handleSelectWeek = (weekId: string) => {
    setSearchParams({ week: weekId });
  };

  const handleJumpToHeading = (headingIndex: number) => {
    const container = articleContainerRef.current;
    if (!container) return;
    const nodes = container.querySelectorAll("h2, h3");
    const target = nodes[headingIndex];
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (!dataset || !overallStats || !selectedWeek) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-32 rounded-2xl bg-zinc-200 dark:bg-zinc-800/60" />
        <div className="h-20 rounded-2xl bg-zinc-200 dark:bg-zinc-800/60" />
        <div className="h-96 rounded-2xl bg-zinc-200 dark:bg-zinc-800/60" />
      </div>
    );
  }

  const { textbook, taskById, lessonByTaskId } = dataset;
  const currentWeekStats =
    overallStats.perWeek.find((p) => p.week.id === selectedWeek.id)?.stats ??
    computeWeekStats(selectedWeek, progress, taskById, includeBonus);

  const renderTaskRow = (tid: string, index: number, isBonus: boolean) => {
    const task = taskById[tid];
    if (!task) return null;
    const st = getTaskProgress(tid).status;
    const lesson = lessonByTaskId[tid];
    const mainTopic = task.topics[0] ? TOPIC_LABELS[task.topics[0]] ?? task.topics[0] : null;

    return (
      <Link
        key={tid}
        to={`/task/${tid}?fromWeek=${selectedWeek.id}`}
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3.5 transition hover:bg-zinc-50 dark:hover:bg-zinc-800/40 ${
          isBonus && !includeBonus ? "opacity-75" : ""
        }`}
      >
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-start gap-2.5">
            <span className="font-mono text-xs text-zinc-400 w-5 shrink-0 pt-0.5">
              {index + 1}.
            </span>
            <span className="text-sm font-medium leading-snug break-words">
              <InlineMathText text={getEffectiveTitle(task)} />
            </span>
            {task.kind === "contest_link" && (
              <ExternalLink className="h-3.5 w-3.5 shrink-0 mt-1 text-indigo-400" />
            )}
          </div>
          <div className="pl-7 flex flex-wrap items-center gap-1.5 text-xs">
            <DifficultyBadge
              score={task.difficulty_score}
              reason={task.difficulty_reason}
              estimatedFromUrl={task.difficulty_estimated_from_url}
            />
            <TrackBadge task={task} />
            <span className="rounded bg-zinc-500/10 px-1.5 py-0.5 text-[11px] text-zinc-600 dark:text-zinc-300">
              {task.source.org}
            </span>
            {task.estimated_minutes && (
              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                <Clock className="h-3 w-3" />~{task.estimated_minutes} мин
              </span>
            )}
            {mainTopic && (
              <span className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-[11px] text-indigo-700 dark:text-indigo-300">
                {mainTopic}
              </span>
            )}
            {lesson && (
              <span className="hidden md:inline text-[11px] text-zinc-400 truncate max-w-[220px]">
                · {lesson.title}
              </span>
            )}
            {task.needs_manual_title && <ManualTitleBadge />}
          </div>
        </div>
        <div className="pl-7 sm:pl-0 shrink-0 flex items-center gap-2">
          <StatusBadge status={st} />
          <ArrowRight className="h-3.5 w-3.5 text-zinc-400 hidden sm:block" />
        </div>
      </Link>
    );
  };

  return (
    <div className="space-y-5">
      {/* Компактный трекер курса подготовки к РЭ ВсОШ ИИ */}
      <section className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/10 via-white to-white dark:from-indigo-500/15 dark:via-[#14161d] dark:to-[#14161d] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-2.5 py-0.5 font-semibold text-white">
                <GraduationCap className="h-3.5 w-3.5" />
                РЭ ВсОШ ИИ · {textbook.examDates.summary}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/70 px-2.5 py-0.5 font-medium text-zinc-700 dark:text-zinc-300">
                <Calendar className="h-3 w-3 text-indigo-500" />
                {daysToTour1 > 0
                  ? `До Тура 1: ${daysToTour1} дн.`
                  : daysToTour1 >= -2
                  ? "Идут туры РЭ!"
                  : "Сезон 2026/27"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                <Compass className="h-3 w-3" />
                По календарю: Неделя {recommendedWeekNum}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              {textbook.title}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl">
              {textbook.subtitle} · Бюджет: {textbook.weeklyBudget.label}
            </p>
          </div>

          {/* Переключатель режима нагрузки: Ядро vs С бонусом */}
          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-1">
              <button
                type="button"
                onClick={() => setIncludeBonus(false)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  !includeBonus
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                Ядро (~4–4.5 ч)
              </button>
              <button
                type="button"
                onClick={() => setIncludeBonus(true)}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  includeBonus
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <Flame className="h-3.5 w-3.5" />С бонусом (~5.5–6 ч)
              </button>
            </div>
            {selectedWeek.weekNumber !== recommendedWeekNum && (
              <button
                type="button"
                onClick={() => handleSelectWeek(`week-${recommendedWeekNum}`)}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline self-start sm:self-end"
              >
                Вернуться к рекомендуемой Неделе {recommendedWeekNum} →
              </button>
            )}
          </div>
        </div>

        {/* Общие метрики прогресса */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white/80 dark:bg-[#11131a]/80 px-3.5 py-2.5">
            <div className="text-[11px] text-zinc-500">Общий прогресс</div>
            <div className="mt-0.5 text-base font-bold font-mono">
              {overallStats.overallPct}%
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white/80 dark:bg-[#11131a]/80 px-3.5 py-2.5">
            <div className="text-[11px] text-zinc-500">Задачи ядра</div>
            <div className="mt-0.5 text-base font-bold font-mono">
              {overallStats.solvedCoreTasks}/{overallStats.totalCoreTasks}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white/80 dark:bg-[#11131a]/80 px-3.5 py-2.5">
            <div className="text-[11px] text-zinc-500">Часы практики ядра</div>
            <div className="mt-0.5 text-base font-bold font-mono">
              {formatMinutesAsHours(overallStats.solvedCoreMinutes)} /{" "}
              {formatMinutesAsHours(overallStats.totalCoreTaskMinutes)}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white/80 dark:bg-[#11131a]/80 px-3.5 py-2.5">
            <div className="text-[11px] text-zinc-500">Закрыто недель / чеклист</div>
            <div className="mt-0.5 text-base font-bold font-mono">
              {overallStats.completedWeeks}/7 · {overallStats.doneChecklist}/
              {overallStats.totalChecklist}
            </div>
          </div>
        </div>
      </section>

      {/* Переключатель Недель 1–7 */}
      <nav
        aria-label="Недели учебника"
        className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2"
      >
        {overallStats.perWeek.map(({ week, stats }) => {
          const isSelected = week.id === selectedWeek.id;
          const isRec = week.weekNumber === recommendedWeekNum;
          const isDone = stats.pct === 100;

          return (
            <button
              key={week.id}
              type="button"
              onClick={() => handleSelectWeek(week.id)}
              className={`group rounded-xl border p-2.5 text-left transition ${
                isSelected
                  ? "border-indigo-500 bg-indigo-500/10 dark:bg-indigo-500/15 ring-1 ring-indigo-500/40"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161d] hover:border-indigo-500/50"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  Неделя {week.weekNumber}
                </span>
                {isDone ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                ) : isRec ? (
                  <span
                    className="h-2 w-2 rounded-full bg-indigo-500 shrink-0"
                    title="Текущая по календарю"
                  />
                ) : null}
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-500 truncate">
                {week.dateRange}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-zinc-500">
                <span>
                  {stats.activeSolvedTasks}/{stats.activeTotalTasks}
                </span>
                <span>{stats.pct}%</span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    isDone ? "bg-emerald-500" : "bg-indigo-500"
                  }`}
                  style={{ width: `${stats.pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </nav>

      {/* Паспорт выбранной недели */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 font-semibold text-indigo-700 dark:text-indigo-300">
                Неделя {selectedWeek.weekNumber} · {selectedWeek.dateRange}
              </span>
              {selectedWeek.weekNumber === recommendedWeekNum && (
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                  Рекомендуется сейчас
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-zinc-500">
                <Clock className="h-3.5 w-3.5" />
                Ядро: ~{selectedWeek.coreMinutes} мин ({selectedWeek.theoryMinutes} мин теория +{" "}
                {selectedWeek.coreTasksMinutes} мин задачи)
                {includeBonus && ` · Бонус: +${selectedWeek.bonusMinutes} мин`}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight">
              <InlineMathText text={selectedWeek.title} />
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              <InlineMathText text={selectedWeek.subtitle} />
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            <span className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 px-3 py-1.5 font-mono text-xs font-semibold">
              Прогресс: {currentWeekStats.pct}%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-[#101218] p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              <Target className="h-3.5 w-3.5 text-indigo-500" /> Цель недели
            </div>
            <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
              <InlineMathText text={selectedWeek.goal} />
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-[#101218] p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Фокус на РЭ ВсОШ
            </div>
            <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
              <InlineMathText text={selectedWeek.examFocus} />
            </p>
          </div>
        </div>

        {/* Скрываемые подсказки по тайм-менеджменту и регламенту */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowTips((v) => !v)}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition"
          >
            <span>Подсказки по тайм-менеджменту и регламенту РЭ 2026/27</span>
            {showTips ? (
              <ChevronDown className="h-4 w-4 shrink-0" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0" />
            )}
          </button>
          {showTips && (
            <div className="border-t border-zinc-200 dark:border-zinc-800/80 p-3.5 space-y-2.5 text-xs text-zinc-600 dark:text-zinc-300 bg-zinc-50/50 dark:bg-[#0f1117]">
              <p>
                <strong className="text-zinc-900 dark:text-zinc-100">Недельный ритм: </strong>
                {textbook.rhythmAdvice}
              </p>
              <p>
                <strong className="text-zinc-900 dark:text-zinc-100">Регламент 2026/27: </strong>
                {textbook.officialRequirements2627.format} {textbook.officialRequirements2627.platform}{" "}
                {textbook.officialRequirements2627.submissionRules}
              </p>
            </div>
          )}
        </div>

        {/* Особый блок тактики между турами для Недели 7 */}
        {selectedWeek.betweenToursTactics && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3 text-xs sm:text-sm">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-semibold text-amber-900 dark:text-amber-200">
                  {selectedWeek.betweenToursTactics.title} ({selectedWeek.betweenToursTactics.date} · ~
                  {selectedWeek.betweenToursTactics.lightReviewMinutes} мин)
                </div>
                <p className="text-amber-800 dark:text-amber-200/90 text-xs leading-relaxed">
                  {selectedWeek.betweenToursTactics.summary}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-white/70 dark:bg-[#14161d]/80 p-3 space-y-1.5 border border-amber-500/20">
                <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                  Лёгкое повторение 24 января (45 мин):
                </div>
                <ul className="list-disc pl-4 space-y-1 text-zinc-700 dark:text-zinc-300">
                  {selectedWeek.betweenToursTactics.lightReviewPlan.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg bg-white/70 dark:bg-[#14161d]/80 p-3 space-y-1.5 border border-amber-500/20">
                <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                  Чеклист сабмита CSV / .py / .ipynb:
                </div>
                <ul className="list-disc pl-4 space-y-1 text-zinc-700 dark:text-zinc-300">
                  {selectedWeek.betweenToursTactics.submissionChecklist.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="rounded-lg bg-white/80 dark:bg-[#14161d]/90 p-3 text-xs text-zinc-700 dark:text-zinc-200 border border-amber-500/25">
              <strong>Правило первых 45 минут на Туре 2: </strong>
              {selectedWeek.betweenToursTactics.tour2First45MinutesRule}
            </div>
          </div>
        )}
      </section>

      {/* Вкладки внутри недели */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("theory")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition ${
            activeTab === "theory"
              ? "bg-indigo-600 text-white"
              : "bg-white dark:bg-[#14161d] border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-indigo-500/50"
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Теория и шаблоны кода (~{selectedWeek.theoryMinutes} мин)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("tasks")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition ${
            activeTab === "tasks"
              ? "bg-indigo-600 text-white"
              : "bg-white dark:bg-[#14161d] border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-indigo-500/50"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>
            Задачи недели ({currentWeekStats.activeSolvedTasks}/{currentWeekStats.activeTotalTasks})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("practice")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition ${
            activeTab === "practice"
              ? "bg-indigo-600 text-white"
              : "bg-white dark:bg-[#14161d] border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-indigo-500/50"
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>
            Практика и самопроверка ({currentWeekStats.checklistDone}/{currentWeekStats.checklistTotal})
          </span>
        </button>
      </div>

      {/* Вкладка 1: Теория, тонкости и боевые шаблоны кода */}
      {activeTab === "theory" && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
          {/* Оглавление по заголовкам */}
          <aside className="lg:col-span-1 lg:sticky lg:top-6 rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              <List className="h-3.5 w-3.5 text-indigo-500" /> Оглавление главы
            </div>
            {tocHeadings.length > 0 ? (
              <nav className="space-y-1">
                {tocHeadings.map((h) => (
                  <button
                    key={h.index}
                    type="button"
                    onClick={() => handleJumpToHeading(h.index)}
                    className={`block w-full text-left rounded-lg px-2 py-1 text-xs transition hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300 ${
                      h.level === 2
                        ? "font-medium text-zinc-800 dark:text-zinc-200"
                        : "pl-4 text-zinc-500 dark:text-zinc-400"
                    }`}
                  >
                    {h.title}
                  </button>
                ))}
              </nav>
            ) : (
              <div className="text-xs text-zinc-500">Загрузка оглавления...</div>
            )}
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setActiveTab("tasks")}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-500 transition"
              >
                <span>К задачам недели</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </aside>

          {/* Контент главы Markdown + KaTeX */}
          <article
            ref={articleContainerRef}
            className="lg:col-span-3 rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-4 sm:p-6 min-w-0 [&_h2]:scroll-mt-20 [&_h3]:scroll-mt-20"
          >
            {chapterLoading ? (
              <div className="py-10 text-center text-sm text-zinc-500">
                Загрузка главы учебника...
              </div>
            ) : (
              <MarkdownRenderer
                content={chapterMd}
                onImageClick={(src, alt) => setLightbox({ src, alt })}
              />
            )}
          </article>
        </div>
      )}

      {/* Вкладка 2: Задачи недели (по шагам) */}
      {activeTab === "tasks" && (
        <div className="space-y-5">
          {/* Обязательное ядро */}
          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 px-4 py-3.5 bg-zinc-50/70 dark:bg-[#11131a]">
              <div>
                <h3 className="text-sm sm:text-base font-semibold">
                  Обязательное ядро (~{formatMinutesAsHours(selectedWeek.coreTasksMinutes)} практики)
                </h3>
                <p className="text-xs text-zinc-500">
                  Решайте по порядку; статус синхронизируется с Роудмапом и Сборником.
                </p>
              </div>
              <span className="rounded-lg bg-indigo-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                {currentWeekStats.coreSolved}/{currentWeekStats.coreTotal} решено
              </span>
            </div>
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800/70">
              {selectedWeek.coreTaskIds.map((tid, idx) => renderTaskRow(tid, idx, false))}
            </div>
          </section>

          {/* Дополнительное углубление */}
          {selectedWeek.bonusTaskIds.length > 0 && (
            <section
              className={`rounded-2xl border bg-white dark:bg-[#14161d] overflow-hidden transition ${
                includeBonus
                  ? "border-amber-500/40"
                  : "border-zinc-200 dark:border-zinc-800/90"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 px-4 py-3.5 bg-zinc-50/70 dark:bg-[#11131a]">
                <div>
                  <h3 className="text-sm sm:text-base font-semibold flex items-center gap-2">
                    <Flame className="h-4 w-4 text-amber-500" />
                    Дополнительное углубление (+{selectedWeek.bonusMinutes} мин, для режима 5–6 ч/нед)
                  </h3>
                  <p className="text-xs text-zinc-500">
                    {includeBonus
                      ? "Включены в вашу цель недели."
                      : "Опционально — берите, если все задачи ядра уже закрыты."}
                  </p>
                </div>
                <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
                  {currentWeekStats.bonusSolved}/{currentWeekStats.bonusTotal} решено
                </span>
              </div>
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800/70">
                {selectedWeek.bonusTaskIds.map((tid, idx) => renderTaskRow(tid, idx, true))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Вкладка 3: Внешняя практика и чеклист самопроверки */}
      {activeTab === "practice" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* Внешние ресурсы */}
          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-4 sm:p-5 space-y-3.5">
            <div>
              <h3 className="text-base font-semibold">Внешняя практика и справочники</h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Проверенные материалы, если хочется отработать базу до автоматизма.
              </p>
            </div>
            <div className="space-y-2.5">
              {selectedWeek.externalResources.map((res, idx) => (
                <a
                  key={idx}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 hover:border-indigo-500/50 hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium group-hover:text-indigo-500 transition">
                      {res.title}
                    </span>
                    <ExternalLink className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-indigo-500 mt-0.5" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded bg-indigo-500/10 px-2 py-0.5 font-medium text-indigo-700 dark:text-indigo-300">
                      {res.source}
                    </span>
                    <span className="inline-flex items-center gap-1 text-zinc-500">
                      <Clock className="h-3 w-3" />~{res.minutes} мин
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {res.purpose}
                  </p>
                </a>
              ))}
            </div>
          </section>

          {/* Интерактивный чеклист самопроверки */}
          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold">Что я должен уметь к концу недели</h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Отметки сохраняются локально и синхронизируются в GitHub Gist.
                </p>
              </div>
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                {currentWeekStats.checklistDone}/{currentWeekStats.checklistTotal}
              </span>
            </div>

            <div className="space-y-2">
              {selectedWeek.pitfallsChecklist.map((item) => {
                const checked = getChecklistChecked(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleChecklistItem(item.id)}
                    className={`w-full flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      checked
                        ? "border-emerald-500/40 bg-emerald-500/10"
                        : "border-zinc-200 dark:border-zinc-800 hover:border-indigo-500/40"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                        checked
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span
                      className={`text-xs sm:text-sm leading-relaxed ${
                        checked
                          ? "text-zinc-900 dark:text-zinc-100"
                          : "text-zinc-700 dark:text-zinc-300"
                      }`}
                    >
                      <InlineMathText text={item.text} />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Lightbox для иллюстраций главы */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            className="absolute right-4 top-4 rounded-full bg-zinc-900/80 p-2 text-white hover:bg-zinc-800"
            title="Закрыть (Esc)"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightbox.src}
            alt={lightbox.alt ?? "Иллюстрация"}
            className="max-h-[90vh] max-w-[95vw] rounded-xl bg-white p-2 object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

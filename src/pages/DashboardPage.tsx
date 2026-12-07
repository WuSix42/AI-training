import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CheckCircle2, Flame, GraduationCap, RotateCcw, Sparkles } from "lucide-react";
import { useApp } from "../context/AppContext";
import { LEARNING_TRACK_LABELS, getLearningTrack, type LearningTrackKey } from "../types";
import { DifficultyBadge, StatusBadge, TrackBadge } from "../components/Badges";
import { InlineMathText } from "../components/InlineMathText";
import { computeWeekStats, formatMinutesAsHours, getRecommendedWeekNumber } from "../utils/textbookUtils";

export const DashboardPage: React.FC = () => {
  const { dataset, progress, getTaskProgress, getEffectiveTitle } = useApp();

  const stats = useMemo(() => {
    if (!dataset) return null;
    const { tasks, roadmap, roadmapOrderIds, taskById } = dataset;

    let solved = 0;
    let inProgress = 0;
    let review = 0;
    const reviewTasks = [];

    const byTrack: Record<LearningTrackKey, { total: number; solved: number }> = {
      math: { total: 0, solved: 0 },
      ml_coding: { total: 0, solved: 0 },
      practice: { total: 0, solved: 0 },
    };

    const byDiff: Record<number, { total: number; solved: number }> = {
      1: { total: 0, solved: 0 },
      2: { total: 0, solved: 0 },
      3: { total: 0, solved: 0 },
      4: { total: 0, solved: 0 },
      5: { total: 0, solved: 0 },
    };

    for (const t of tasks) {
      const rec = progress.tasks[t.id];
      const st = rec?.status ?? "unsolved";
      if (st === "solved") solved++;
      else if (st === "in_progress") inProgress++;
      else if (st === "review") {
        review++;
        reviewTasks.push(t);
      }

      const tk = getLearningTrack(t);
      byTrack[tk].total++;
      if (st === "solved") byTrack[tk].solved++;

      byDiff[t.difficulty_score].total++;
      if (st === "solved") byDiff[t.difficulty_score].solved++;
    }

    // Следующая нерешённая задача по порядку Роудмапа (сначала пропускаем is_mock_exam)
    let nextTask = null;
    for (const tid of roadmapOrderIds) {
      const t = taskById[tid];
      if (!t || t.is_mock_exam) continue;
      const st = progress.tasks[tid]?.status ?? "unsolved";
      if (st !== "solved") {
        nextTask = t;
        break;
      }
    }
    if (!nextTask) {
      for (const tid of roadmapOrderIds) {
        const t = taskById[tid];
        if (!t) continue;
        const st = progress.tasks[tid]?.status ?? "unsolved";
        if (st !== "solved") {
          nextTask = t;
          break;
        }
      }
    }

    const moduleStats = roadmap.modules.map((m) => {
      const ids = m.lessons.flatMap((l) => l.task_ids);
      const mSolved = ids.filter((id) => (progress.tasks[id]?.status ?? "unsolved") === "solved").length;
      return {
        module: m,
        total: ids.length,
        solved: mSolved,
        pct: ids.length ? Math.round((mSolved / ids.length) * 100) : 0,
      };
    });

    return {
      total: tasks.length,
      solved,
      inProgress,
      review,
      pct: tasks.length ? Math.round((solved / tasks.length) * 100) : 0,
      byTrack,
      byDiff,
      nextTask,
      reviewTasks,
      moduleStats,
    };
  }, [dataset, progress.tasks]);

  if (!dataset || !stats) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 rounded-2xl bg-zinc-200 dark:bg-zinc-800/60" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-24 rounded-2xl bg-zinc-200 dark:bg-zinc-800/60" />
          <div className="h-24 rounded-2xl bg-zinc-200 dark:bg-zinc-800/60" />
          <div className="h-24 rounded-2xl bg-zinc-200 dark:bg-zinc-800/60" />
        </div>
      </div>
    );
  }

  const nextLesson = stats.nextTask ? dataset.lessonByTaskId[stats.nextTask.id] : null;
  const nextModule = stats.nextTask ? dataset.moduleByTaskId[stats.nextTask.id] : null;

  const recWeekNum = getRecommendedWeekNumber();
  const currentTextbookWeek =
    dataset.textbook.weeks.find((w) => w.weekNumber === recWeekNum) ?? dataset.textbook.weeks[0];
  const currentWeekStats = currentTextbookWeek
    ? computeWeekStats(currentTextbookWeek, progress, dataset.taskById, false)
    : null;
  const totalTextbookCoreTasks = dataset.textbook.weeks.reduce(
    (acc, w) => acc + w.coreTaskIds.length,
    0
  );
  const solvedTextbookCoreTasks = dataset.textbook.weeks.reduce(
    (acc, w) =>
      acc +
      w.coreTaskIds.filter((id) => (progress.tasks[id]?.status ?? "unsolved") === "solved").length,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Обзор подготовки</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Цель: региональный этап ВсОШ по ИИ (23–25 января) и выход на заключительный этап.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161d] px-3.5 py-2 text-xs font-medium">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          <span>
            Решено <strong className="text-zinc-900 dark:text-white">{stats.solved}</strong> из {stats.total} ({stats.pct}%)
          </span>
        </div>
      </div>

      {/* Карточка "Продолжить обучение" */}
      <section className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/10 via-white to-white dark:from-indigo-500/15 dark:via-[#14161d] dark:to-[#14161d] p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-4 w-4" /> Продолжить обучение
          </span>
          {nextModule && nextLesson && (
            <span className="truncate font-normal text-zinc-500 dark:text-zinc-400">
              Модуль {nextModule.order} · Урок {nextModule.order}.{nextLesson.order}
            </span>
          )}
        </div>

        {stats.nextTask ? (
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0 space-y-2">
              <h2 className="text-lg font-semibold leading-snug break-words">
                <InlineMathText text={getEffectiveTitle(stats.nextTask)} />
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <DifficultyBadge
                  score={stats.nextTask.difficulty_score}
                  reason={stats.nextTask.difficulty_reason}
                  estimatedFromUrl={stats.nextTask.difficulty_estimated_from_url}
                />
                <TrackBadge task={stats.nextTask} />
                <span className="rounded-md bg-zinc-500/10 px-2 py-0.5 text-zinc-600 dark:text-zinc-300">
                  {stats.nextTask.source.org}
                </span>
                <StatusBadge status={getTaskProgress(stats.nextTask.id).status} />
                {stats.nextTask.estimated_minutes && (
                  <span className="text-zinc-500">~{stats.nextTask.estimated_minutes} мин</span>
                )}
              </div>
            </div>
            <Link
              to={`/task/${stats.nextTask.id}`}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 transition"
            >
              <span>Открыть задачу</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-3 text-sm text-emerald-500 font-medium">
            Все задачи ({stats.total}) пройдены! Можно переходить к повторению сложных разборов или повторным пробникам.
          </div>
        )}
      </section>

      {/* Виджет учебника к РЭ */}
      {currentTextbookWeek && currentWeekStats && (
        <section className="rounded-2xl border border-emerald-500/30 bg-white dark:bg-[#14161d] p-5 shadow-sm space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <GraduationCap className="h-4 w-4" />
                  План учебника к РЭ (23–25 янв)
                </span>
                <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                  Неделя {currentTextbookWeek.weekNumber} · {currentTextbookWeek.dateRange}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-semibold leading-snug">
                <InlineMathText text={currentTextbookWeek.title} />
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Ядро недели: {currentWeekStats.coreSolved}/{currentWeekStats.coreTotal} задач · Чеклист:{" "}
                {currentWeekStats.checklistDone}/{currentWeekStats.checklistTotal} · Бюджет:{" "}
                ~{formatMinutesAsHours(currentTextbookWeek.coreMinutes)} (всего по учебнику:{" "}
                {solvedTextbookCoreTasks}/{totalTextbookCoreTasks})
              </p>
            </div>
            <Link
              to={`/textbook?week=${currentTextbookWeek.id}`}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              <span>Открыть Неделю {currentTextbookWeek.weekNumber}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${currentWeekStats.pct}%` }}
            />
          </div>
        </section>
      )}

      {/* Сводные метрики + Треки + Сложности */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Прогресс по трекам</h2>
            <span className="text-xs text-zinc-500">
              В процессе: {stats.inProgress} · Повтор: {stats.review}
            </span>
          </div>
          <div className="space-y-3.5">
            {(Object.keys(LEARNING_TRACK_LABELS) as LearningTrackKey[]).map((key) => {
              const item = stats.byTrack[key];
              const pct = item.total ? Math.round((item.solved / item.total) * 100) : 0;
              return (
                <div key={key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      {LEARNING_TRACK_LABELS[key]}
                    </span>
                    <span className="font-mono text-zinc-500">
                      {item.solved}/{item.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Прогресс по сложности (1–5)</h2>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="space-y-2.5">
            {[1, 2, 3, 4, 5].map((d) => {
              const item = stats.byDiff[d];
              const pct = item.total ? Math.round((item.solved / item.total) * 100) : 0;
              const barColor =
                d <= 2 ? "bg-emerald-500" : d === 3 ? "bg-amber-500" : d === 4 ? "bg-orange-500" : "bg-rose-500";
              return (
                <div key={d} className="flex items-center gap-3 text-xs">
                  <span className="w-20 shrink-0 font-medium text-zinc-600 dark:text-zinc-400">
                    Уровень {d}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-16 shrink-0 text-right font-mono text-zinc-500">
                    {item.solved}/{item.total}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Быстрый переход к задачам на повторение */}
      {stats.reviewTasks.length > 0 && (
        <section className="rounded-2xl border border-violet-500/30 bg-white dark:bg-[#14161d] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2 text-violet-600 dark:text-violet-300">
              <RotateCcw className="h-4 w-4" />
              Задачи со статусом «Повторить» ({stats.reviewTasks.length})
            </h2>
            <Link to="/catalog?status=review" className="text-xs text-indigo-500 hover:underline">
              Все в сборнике →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {stats.reviewTasks.slice(0, 6).map((t) => (
              <Link
                key={t.id}
                to={`/task/${t.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 hover:border-violet-500/50 transition"
              >
                <span className="truncate text-sm font-medium">
                  <InlineMathText text={getEffectiveTitle(t)} />
                </span>
                <DifficultyBadge score={t.difficulty_score} estimatedFromUrl={t.difficulty_estimated_from_url} />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Модули учебника */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-500" />
            Прогресс по модулям роудмапа
          </h2>
          <Link to="/roadmap" className="text-xs text-indigo-500 hover:underline">
            Открыть учебник →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {stats.moduleStats.map(({ module, total, solved: mSolved, pct }) => (
            <Link
              key={module.id}
              to={`/roadmap?module=${module.id}`}
              className="group rounded-xl border border-zinc-200 dark:border-zinc-800/80 p-3.5 hover:border-indigo-500/50 transition space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-medium leading-snug group-hover:text-indigo-500 transition">
                  <InlineMathText text={module.title} />
                </span>
                <span className="shrink-0 font-mono text-xs text-zinc-500">
                  {mSolved}/{total}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

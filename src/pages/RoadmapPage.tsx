import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, BookOpen, ChevronDown, ChevronRight, ExternalLink, FileText } from "lucide-react";
import { useApp } from "../context/AppContext";
import { loadLessonTheory } from "../utils/dataLoader";
import { MarkdownRenderer } from "../components/MarkdownRenderer";
import { InlineMathText } from "../components/InlineMathText";
import { DifficultyBadge, ManualTitleBadge, StatusBadge, TrackBadge } from "../components/Badges";

const TheoryAccordion: React.FC<{ lessonId: string }> = ({ lessonId }) => {
  const [open, setOpen] = useState(false);
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && markdown === null && !loading) {
      setLoading(true);
      const text = await loadLessonTheory(lessonId);
      setMarkdown(text);
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.04] dark:bg-indigo-500/[0.06] overflow-hidden">
      <button
        type="button"
        onClick={toggle}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/10 transition"
      >
        <span className="inline-flex items-center gap-2">
          <FileText className="h-4 w-4 shrink-0" />
          <span>Теория и шпаргалка к уроку</span>
        </span>
        {open ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
      </button>
      {open && (
        <div className="border-t border-indigo-500/20 px-4 py-3 bg-white/70 dark:bg-[#101218]/70">
          {loading ? (
            <div className="text-xs text-zinc-500 py-2">Загрузка шпаргалки...</div>
          ) : (
            <MarkdownRenderer content={markdown ?? ""} />
          )}
        </div>
      )}
    </div>
  );
};

export const RoadmapPage: React.FC = () => {
  const { dataset, getTaskProgress, getEffectiveTitle } = useApp();
  const [searchParams] = useSearchParams();
  const focusedModule = searchParams.get("module");

  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [expandedLessons, setExpandedLessons] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!dataset) return;
    if (focusedModule) {
      setExpandedModules((prev) => ({ ...prev, [focusedModule]: true }));
      const target = dataset.roadmap.modules.find((m) => m.id === focusedModule);
      if (target && target.lessons[0]) {
        setExpandedLessons((prev) => ({ ...prev, [target.lessons[0].id]: true }));
      }
    } else if (Object.keys(expandedModules).length === 0 && dataset.roadmap.modules[0]) {
      const firstMod = dataset.roadmap.modules[0];
      setExpandedModules({ [firstMod.id]: true });
      if (firstMod.lessons[0]) {
        setExpandedLessons({ [firstMod.lessons[0].id]: true });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset, focusedModule]);

  if (!dataset) {
    return <div className="text-sm text-zinc-500">Загрузка роудмапа...</div>;
  }

  const toggleModule = (mid: string) =>
    setExpandedModules((prev) => ({ ...prev, [mid]: !prev[mid] }));
  const toggleLesson = (lid: string) =>
    setExpandedLessons((prev) => ({ ...prev, [lid]: !prev[lid] }));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
          <BookOpen className="h-6 w-6 text-indigo-500" />
          Роудмап-учебник
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {dataset.roadmap.total_modules} модулей · {dataset.roadmap.total_lessons} уроков · {dataset.roadmap.total_tasks} задач в порядке роста сложности.
        </p>
      </div>

      <div className="space-y-4">
        {dataset.roadmap.modules.map((mod) => {
          const allModIds = mod.lessons.flatMap((l) => l.task_ids);
          const modSolved = allModIds.filter((id) => getTaskProgress(id).status === "solved").length;
          const modPct = allModIds.length ? Math.round((modSolved / allModIds.length) * 100) : 0;
          const isModOpen = !!expandedModules[mod.id];
          const isMockModule = mod.id === "m8-mock-exams";

          return (
            <section
              key={mod.id}
              id={`module-${mod.id}`}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => toggleModule(mod.id)}
                className="w-full p-4 sm:p-5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      {isModOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
                      )}
                      <h2 className="text-base sm:text-lg font-semibold leading-snug">
                        <InlineMathText text={mod.title} />
                      </h2>
                    </div>
                    <p className="pl-6 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                      <InlineMathText text={mod.goal} />
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      {modSolved}/{allModIds.length}
                    </div>
                    <div className="text-[11px] text-zinc-500">{modPct}%</div>
                  </div>
                </div>
                <div className="mt-3 pl-6">
                  <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                      style={{ width: `${modPct}%` }}
                    />
                  </div>
                </div>
              </button>

              {isModOpen && (
                <div className="border-t border-zinc-200 dark:border-zinc-800/80 p-3 sm:p-4 space-y-3 bg-zinc-50/60 dark:bg-[#0f1117]">
                  {isMockModule && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
                      <div>
                        <strong>Решай целиком на время, не открывай условия заранее.</strong> Здесь собраны боевые туры финала ВсОИИ 2025, актуального сезона ВсОИИ 2026 и СПбГУ 2026 (<code className="font-mono">is_mock_exam: true</code>).
                      </div>
                    </div>
                  )}

                  {mod.lessons.map((lesson) => {
                    const lSolved = lesson.task_ids.filter((id) => getTaskProgress(id).status === "solved").length;
                    const lPct = lesson.task_ids.length
                      ? Math.round((lSolved / lesson.task_ids.length) * 100)
                      : 0;
                    const isLessonOpen = !!expandedLessons[lesson.id];

                    return (
                      <div
                        key={lesson.id}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#151821] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleLesson(lesson.id)}
                          className="w-full px-4 py-3 text-left hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                {isLessonOpen ? (
                                  <ChevronDown className="h-4 w-4 shrink-0 text-indigo-500" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
                                )}
                                <h3 className="text-sm sm:text-[15px] font-semibold leading-snug">
                                  <InlineMathText text={lesson.title} />
                                </h3>
                              </div>
                              <p className="mt-1 pl-6 text-xs text-zinc-500 dark:text-zinc-400">
                                <InlineMathText text={lesson.summary} />
                              </p>
                            </div>
                            <span className="shrink-0 rounded-md bg-zinc-500/10 px-2 py-0.5 font-mono text-xs text-zinc-600 dark:text-zinc-300">
                              {lSolved}/{lesson.task_ids.length} ({lPct}%)
                            </span>
                          </div>
                        </button>

                        {isLessonOpen && (
                          <div className="border-t border-zinc-200 dark:border-zinc-800/80 p-3 sm:p-4 space-y-3">
                            <TheoryAccordion lessonId={lesson.id} />

                            <div className="divide-y divide-zinc-200 dark:divide-zinc-800/70 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-white dark:bg-[#12141c]">
                              {lesson.task_ids.map((tid, idx) => {
                                const task = dataset.taskById[tid];
                                if (!task) return null;
                                const st = getTaskProgress(tid).status;
                                return (
                                  <Link
                                    key={tid}
                                    to={`/task/${tid}`}
                                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition"
                                  >
                                    <div className="min-w-0 space-y-1">
                                      <div className="flex items-start gap-2">
                                        <span className="font-mono text-xs text-zinc-400 w-5 shrink-0 pt-0.5">
                                          {idx + 1}.
                                        </span>
                                        <span className="text-sm font-medium leading-relaxed break-words">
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
                                        <span className="rounded bg-zinc-500/10 px-1.5 py-0.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                                          {task.source.org}
                                        </span>
                                        {task.estimated_minutes && (
                                          <span className="text-[11px] text-zinc-500">
                                            ~{task.estimated_minutes} мин
                                          </span>
                                        )}
                                        {task.needs_manual_title && <ManualTitleBadge />}
                                      </div>
                                    </div>
                                    <div className="pl-7 sm:pl-0 shrink-0">
                                      <StatusBadge status={st} />
                                    </div>
                                  </Link>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};

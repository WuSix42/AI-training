import React, { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Clock,
  Database,
  Download,
  Edit3,
  ExternalLink,
  FileCode2,
  HelpCircle,
  Info,
  Lightbulb,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { STATUS_LABELS, TOPIC_LABELS, type TaskStatus } from "../types";
import { DifficultyBadge, ManualTitleBadge, TrackBadge } from "../components/Badges";
import { InlineMathText } from "../components/InlineMathText";
import { MarkdownRenderer } from "../components/MarkdownRenderer";

export const TaskPage: React.FC = () => {
  const { taskId = "" } = useParams<{ taskId: string }>();
  const [searchParams] = useSearchParams();
  const fromWeekId = searchParams.get("fromWeek");
  const { dataset, getTaskProgress, getEffectiveTitle, updateTaskProgress } = useApp();

  const task = dataset?.taskById[taskId];
  const rec = getTaskProgress(taskId);

  const [noteDraft, setNoteDraft] = useState(rec.note);
  const [notePreview, setNotePreview] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(rec.customTitle ?? "");
  const [showDiffReason, setShowDiffReason] = useState(false);
  const [openHint, setOpenHint] = useState(false);
  const [openSolution, setOpenSolution] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; alt?: string } | null>(null);

  useEffect(() => {
    const r = getTaskProgress(taskId);
    setNoteDraft(r.note);
    setTitleDraft(r.customTitle ?? "");
    setEditingTitle(false);
    setShowDiffReason(false);
    setOpenHint(false);
    setOpenSolution(false);
    setLightbox(null);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [taskId, getTaskProgress]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!dataset) {
    return <div className="text-sm text-zinc-500">Загрузка задачи...</div>;
  }

  if (!task) {
    return (
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161d] p-8 text-center space-y-3">
        <h1 className="text-lg font-semibold">Задача не найдена</h1>
        <p className="text-sm text-zinc-500 font-mono">{taskId}</p>
        <Link to="/catalog" className="inline-flex items-center gap-1.5 text-sm text-indigo-500 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Вернуться в сборник
        </Link>
      </div>
    );
  }

  const mod = dataset.moduleByTaskId[task.id];
  const lesson = dataset.lessonByTaskId[task.id];
  const fromWeek = fromWeekId ? dataset.textbook.weeks.find((w) => w.id === fromWeekId) : undefined;
  const orderIdx = dataset.roadmapOrderIds.indexOf(task.id);
  const prevId = orderIdx > 0 ? dataset.roadmapOrderIds[orderIdx - 1] : null;
  const nextId =
    orderIdx >= 0 && orderIdx < dataset.roadmapOrderIds.length - 1
      ? dataset.roadmapOrderIds[orderIdx + 1]
      : null;
  const prevTask = prevId ? dataset.taskById[prevId] : null;
  const nextTask = nextId ? dataset.taskById[nextId] : null;

  const handleStatusChange = (status: TaskStatus) => {
    updateTaskProgress(task.id, { status });
  };

  const handleNoteChange = (val: string) => {
    setNoteDraft(val);
    updateTaskProgress(task.id, { note: val });
  };

  const handleSaveTitle = (e: React.FormEvent) => {
    e.preventDefault();
    updateTaskProgress(task.id, { customTitle: titleDraft.trim() || undefined });
    setEditingTitle(false);
  };

  const effectiveTitle = getEffectiveTitle(task);
  const displayedResources = (task.resources ?? []).filter(
    (r) => !(task.kind === "contest_link" && r.kind === "contest" && r.url === task.source.external_url)
  );
  const expectedAnswerText =
    task.answer_spec.expected !== null && task.answer_spec.expected !== undefined
      ? typeof task.answer_spec.expected === "object"
        ? JSON.stringify(task.answer_spec.expected)
        : String(task.answer_spec.expected)
      : null;

  const hasAnySolutionContent = Boolean(
    task.solution.solution_md ||
      task.solution.editorial_code ||
      task.solution.rubric_md ||
      (expectedAnswerText && task.kind === "problem")
  );

  return (
    <div className="space-y-5">
      {/* Навигационная цепочка */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {fromWeek && (
            <>
              <Link
                to={`/textbook?week=${fromWeek.id}`}
                className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-0.5 font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20 transition"
              >
                <ArrowLeft className="h-3 w-3" /> Неделя {fromWeek.weekNumber} Учебника
              </Link>
              <span>·</span>
            </>
          )}
          <Link to={mod ? `/roadmap?module=${mod.id}` : "/roadmap"} className="hover:text-indigo-500 truncate">
            {mod ? `Модуль ${mod.order}` : "Роудмап"}
          </Link>
          {lesson && (
            <>
              <span>/</span>
              <span className="truncate max-w-[260px] sm:max-w-md">
                <InlineMathText text={lesson.title} />
              </span>
            </>
          )}
        </div>
        <Link to="/catalog" className="text-indigo-500 hover:underline shrink-0">
          В сборник
        </Link>
      </div>

      {/* Шапка задачи */}
      <header className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-4 sm:p-6 space-y-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md bg-zinc-500/10 px-2 py-0.5 font-medium text-zinc-700 dark:text-zinc-300">
              {task.source.org}
              {task.source.year ? ` · ${task.source.year}` : ""}
              {task.source.stage ? ` · ${task.source.stage}` : ""}
            </span>
            {task.source.track && task.source.track !== "all" && (
              <span className="rounded-md bg-zinc-500/10 px-2 py-0.5 font-mono text-zinc-500">
                трек: {task.source.track}
              </span>
            )}
            <TrackBadge task={task} />
            <div className="inline-flex items-center gap-1">
              <DifficultyBadge
                score={task.difficulty_score}
                reason={task.difficulty_reason}
                estimatedFromUrl={task.difficulty_estimated_from_url}
              />
              {(task.difficulty_reason || task.difficulty_estimated_from_url) && (
                <button
                  type="button"
                  onClick={() => setShowDiffReason((v) => !v)}
                  className="rounded p-0.5 text-zinc-400 hover:text-zinc-200"
                  title="Пояснение сложности"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {task.estimated_minutes && (
              <span className="inline-flex items-center gap-1 text-zinc-500">
                <Clock className="h-3.5 w-3.5" /> ~{task.estimated_minutes} мин
              </span>
            )}
            {task.needs_manual_title && <ManualTitleBadge />}
          </div>

          {showDiffReason && (task.difficulty_reason || task.difficulty_estimated_from_url) && (
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 px-3 py-2 text-xs text-zinc-600 dark:text-zinc-300 space-y-1">
              {task.difficulty_reason && (
                <div>
                  <InlineMathText text={task.difficulty_reason} />
                </div>
              )}
              {task.difficulty_estimated_from_url && (
                <div className="text-amber-700 dark:text-amber-300">
                  Оценка сложности ориентировочная (условие доступно только после входа на платформу).
                </div>
              )}
            </div>
          )}

          <div className="flex items-start justify-between gap-3">
            <h1 className="min-w-0 break-words text-xl sm:text-2xl font-bold leading-snug tracking-tight">
              <InlineMathText text={effectiveTitle} />
            </h1>
            {task.needs_manual_title && (
              <button
                type="button"
                onClick={() => setEditingTitle((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Подписать</span>
              </button>
            )}
          </div>

          {editingTitle && (
            <form
              onSubmit={handleSaveTitle}
              className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                placeholder="Введите понятное название контеста (сохранится в Gist)..."
                className="min-w-0 flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-sm outline-none focus:border-amber-500"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-500"
                >
                  Сохранить
                </button>
                <button
                  type="button"
                  onClick={() => setEditingTitle(false)}
                  className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs"
                >
                  Отмена
                </button>
              </div>
            </form>
          )}

          <div className="flex flex-wrap gap-1.5 pt-1">
            {task.topics.map((tp) => (
              <span
                key={tp}
                className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 px-2 py-0.5 text-[11px] text-zinc-600 dark:text-zinc-400"
              >
                {TOPIC_LABELS[tp] ?? tp}
              </span>
            ))}
          </div>
        </div>

        {/* Крупный переключатель статуса */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800/80">
          {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((st) => {
            const active = rec.status === st;
            const activeCls =
              st === "solved"
                ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : st === "in_progress"
                ? "border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                : st === "review"
                ? "border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300"
                : "border-zinc-500 bg-zinc-500/15 text-zinc-800 dark:text-zinc-200";
            return (
              <button
                key={st}
                type="button"
                onClick={() => handleStatusChange(st)}
                className={`rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-medium transition ${
                  active
                    ? activeCls
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-zinc-400 dark:hover:border-zinc-600"
                }`}
              >
                {STATUS_LABELS[st]}
              </button>
            );
          })}
        </div>
      </header>

      {/* Датасеты и ссылки */}
      {(displayedResources.length > 0 || task.missing_dataset_note) && (
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-4 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
            <Database className="h-4 w-4 text-indigo-400" />
            Датасеты и ссылки
          </h2>

          {displayedResources.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {displayedResources.map((r) => {
                if (r.kind === "dataset_download") {
                  return (
                    <a
                      key={r.url}
                      href={r.url}
                      download
                      className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition"
                    >
                      <Download className="h-4 w-4 shrink-0" />
                      <span>{r.label}</span>
                    </a>
                  );
                }
                const icon =
                  r.kind === "notebook" ? (
                    <FileCode2 className="h-4 w-4 shrink-0" />
                  ) : r.kind === "external_dataset" ? (
                    <Database className="h-4 w-4 shrink-0" />
                  ) : (
                    <ExternalLink className="h-4 w-4 shrink-0" />
                  );
                return (
                  <a
                    key={r.url}
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/70 px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:border-indigo-500 hover:text-indigo-500 transition"
                  >
                    {icon}
                    <span>{r.label}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                  </a>
                );
              })}
            </div>
          )}

          {task.missing_dataset_note && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
              <span>{task.missing_dataset_note}</span>
            </div>
          )}
        </section>
      )}

      {/* Основной контент: Задача vs Контест */}
      {task.kind === "contest_link" ? (
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-5 sm:p-6 space-y-5">
          <MarkdownRenderer content={task.statement_md} onImageClick={(src, alt) => setLightbox({ src, alt })} />

          {task.source.external_url && (
            <div>
              <a
                href={task.source.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition shadow-sm"
              >
                <span>Открыть контест</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          )}

          {task.solution.solution_md && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenSolution((v) => !v)}
                className="w-full flex items-center justify-between px-4 py-3 text-left text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10"
              >
                <span>Разбор решения</span>
                {openSolution ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </button>
              {openSolution && (
                <div className="border-t border-emerald-500/20 p-4 space-y-4">
                  <MarkdownRenderer content={task.solution.solution_md} onImageClick={(src, alt) => setLightbox({ src, alt })} />
                  {task.solution.editorial_code && (
                    <MarkdownRenderer content={`\`\`\`python\n${task.solution.editorial_code}\n\`\`\``} />
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          {/* Условие */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-5 sm:p-6 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Условие</h2>
            <MarkdownRenderer content={task.statement_md} onImageClick={(src, alt) => setLightbox({ src, alt })} />

            {task.assets.images.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {task.assets.images.map((img) => (
                  <button
                    key={img.path}
                    type="button"
                    onClick={() => setLightbox({ src: img.path, alt: img.caption ?? undefined })}
                    className="group rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white p-2 text-left hover:border-indigo-500 transition"
                  >
                    <img
                      src={img.path}
                      alt={img.caption ?? "Иллюстрация"}
                      loading="lazy"
                      className="max-h-64 w-full rounded object-contain"
                    />
                    {img.caption && (
                      <div className="mt-1.5 text-xs text-zinc-600 line-clamp-2">{img.caption}</div>
                    )}
                  </button>
                ))}
              </div>
            )}

            {task.assets.starter_code &&
              !task.statement_md.includes(task.assets.starter_code.slice(0, 40)) && (
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800/80">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                    Заготовка кода (Starter Code)
                  </h3>
                  <MarkdownRenderer content={`\`\`\`python\n${task.assets.starter_code}\n\`\`\``} />
                </div>
              )}

            {task.answer_spec.subquestions && task.answer_spec.subquestions.length > 0 && (
              <div className="pt-2 space-y-2 border-t border-zinc-200 dark:border-zinc-800/80">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Подвопросы</h3>
                {task.answer_spec.subquestions.map((sq) => (
                  <div key={sq.key} className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 text-sm">
                    <span className="font-mono font-semibold text-indigo-500 mr-2">[{sq.key}]</span>
                    <MarkdownRenderer content={sq.prompt_md} className="inline-block" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Спойлер Подсказка */}
          {task.hints.length > 0 && (
            <div className="rounded-2xl border border-amber-500/30 bg-white dark:bg-[#14161d] overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenHint((v) => !v)}
                className="w-full flex items-center justify-between px-5 py-3.5 text-left text-sm font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/5"
              >
                <span className="inline-flex items-center gap-2">
                  <Lightbulb className="h-4 w-4" /> Подсказка ({task.hints.length})
                </span>
                {openHint ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </button>
              {openHint && (
                <div className="border-t border-amber-500/20 px-5 py-4 space-y-2">
                  {task.hints.map((h, i) => (
                    <MarkdownRenderer key={i} content={h} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Спойлер Решение и ответ */}
          {hasAnySolutionContent ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-white dark:bg-[#14161d] overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenSolution((v) => !v)}
                className="w-full flex items-center justify-between px-5 py-3.5 text-left text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/5"
              >
                <span>Решение и ответ</span>
                {openSolution ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </button>
              {openSolution && (
                <div className="border-t border-emerald-500/20 px-5 py-4 space-y-4">
                  {expectedAnswerText && (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm">
                      <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mr-2">
                        Ответ:
                      </span>
                      <span className="font-semibold text-zinc-900 dark:text-white">
                        <InlineMathText text={expectedAnswerText} />
                      </span>
                    </div>
                  )}
                  {task.solution.solution_md && (
                    <MarkdownRenderer
                      content={task.solution.solution_md}
                      onImageClick={(src, alt) => setLightbox({ src, alt })}
                    />
                  )}
                  {task.solution.editorial_code && (
                    <MarkdownRenderer
                      content={`### Эталонный код\n\n\`\`\`${
                        task.solution.solution_source_ref?.endsWith(".java") ? "java" : "python"
                      }\n${task.solution.editorial_code}\n\`\`\``}
                    />
                  )}
                  {task.solution.rubric_md && (
                    <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                        Критерии оценивания
                      </h4>
                      <MarkdownRenderer content={task.solution.rubric_md} />
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161d] px-5 py-3.5 text-xs sm:text-sm text-zinc-500">
              <Info className="h-4 w-4 shrink-0" />
              <span>Официальный разбор отсутствует в архиве</span>
            </div>
          )}
        </section>
      )}

      {/* Личные заметки к задаче */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Личные заметки (Markdown + KaTeX)</h2>
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setNotePreview(false)}
              className={`rounded-md px-2.5 py-1 font-medium ${
                !notePreview ? "bg-indigo-600 text-white" : "text-zinc-500"
              }`}
            >
              Редактор
            </button>
            <button
              type="button"
              onClick={() => setNotePreview(true)}
              className={`rounded-md px-2.5 py-1 font-medium ${
                notePreview ? "bg-indigo-600 text-white" : "text-zinc-500"
              }`}
            >
              Предпросмотр
            </button>
          </div>
        </div>
        {!notePreview ? (
          <textarea
            value={noteDraft}
            onChange={(e) => handleNoteChange(e.target.value)}
            rows={4}
            placeholder="Зафиксируйте идеи, ошибки, формулы или ссылку на свой Colab-ноутбук... (автосохранение)"
            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-3 text-sm outline-none focus:border-indigo-500"
          />
        ) : noteDraft.trim() ? (
          <div className="min-h-[6rem] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3.5">
            <MarkdownRenderer content={noteDraft} />
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 text-xs text-zinc-500">
            Заметка пока пуста.
          </div>
        )}
      </section>

      {/* Навигация назад/вперёд по роудмапу */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        {prevId && prevTask ? (
          <Link
            to={`/task/${prevId}`}
            className="inline-flex min-w-0 items-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#14161d] px-4 py-2.5 text-xs sm:text-sm font-medium hover:border-indigo-500 transition"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="min-w-0 truncate">
              <span className="text-zinc-500 mr-1">Предыдущая:</span>
              <InlineMathText text={getEffectiveTitle(prevTask)} />
            </span>
          </Link>
        ) : (
          <div />
        )}

        {nextId && nextTask && (
          <Link
            to={`/task/${nextId}`}
            className="inline-flex min-w-0 items-center justify-end gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-indigo-500 transition"
          >
            <span className="min-w-0 truncate">
              <span className="opacity-80 mr-1">Следующая:</span>
              <InlineMathText text={getEffectiveTitle(nextTask)} />
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
        )}
      </div>

      {/* Лайтбокс для зума иллюстраций */}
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
          <div className="max-h-[90vh] max-w-[95vw] overflow-auto rounded-xl bg-white p-2" onClick={(e) => e.stopPropagation()}>
            <img src={lightbox.src} alt={lightbox.alt ?? "Изображение"} className="max-h-[82vh] w-auto object-contain" />
            {lightbox.alt && <p className="mt-2 text-center text-xs text-zinc-700">{lightbox.alt}</p>}
          </div>
        </div>
      )}
    </div>
  );
};

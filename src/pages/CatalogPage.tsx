import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ExternalLink, Filter, Library, RotateCcw, Search } from "lucide-react";
import { useApp } from "../context/AppContext";
import {
  LEARNING_TRACK_LABELS,
  STATUS_LABELS,
  getLearningTrack,
  type LearningTrackKey,
  type SourceOrg,
  type TaskStatus,
} from "../types";
import { DifficultyBadge, ManualTitleBadge, StatusBadge, TrackBadge } from "../components/Badges";
import { InlineMathText } from "../components/InlineMathText";

type SortMode = "roadmap" | "diff_asc" | "diff_desc" | "unsolved_first";

const ALL_ORGS: SourceOrg[] = ["ВсОШ ИИ", "ВсОИИ", "НТО", "СПбГУ", "Т-Поколение", "Внешний контест"];

export const CatalogPage: React.FC = () => {
  const { dataset, progress, getTaskProgress, getEffectiveTitle } = useApp();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [trackFilter, setTrackFilter] = useState<LearningTrackKey | "all">("all");
  const [kindFilter, setKindFilter] = useState<"all" | "problem" | "contest_link">("all");
  const [diffFilter, setDiffFilter] = useState<number[]>([]);
  const [orgFilter, setOrgFilter] = useState<SourceOrg | "all">("all");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">(
    () => (searchParams.get("status") as TaskStatus) || "all"
  );
  const [onlyWithSolution, setOnlyWithSolution] = useState(false);
  const [hideMocks, setHideMocks] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("roadmap");
  const [limit, setLimit] = useState(60);

  const roadmapIndexMap = useMemo(() => {
    const map: Record<string, number> = {};
    dataset?.roadmapOrderIds.forEach((id, i) => {
      map[id] = i;
    });
    return map;
  }, [dataset]);

  const toggleDiff = (d: number) => {
    setDiffFilter((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
    setLimit(60);
  };

  const resetFilters = () => {
    setQuery("");
    setModuleFilter("all");
    setTrackFilter("all");
    setKindFilter("all");
    setDiffFilter([]);
    setOrgFilter("all");
    setStatusFilter("all");
    setOnlyWithSolution(false);
    setHideMocks(false);
    setSortMode("roadmap");
    setLimit(60);
  };

  const filtered = useMemo(() => {
    if (!dataset) return [];
    const q = query.trim().toLowerCase();

    const list = dataset.tasks.filter((t) => {
      if (hideMocks && t.is_mock_exam) return false;
      if (kindFilter !== "all" && t.kind !== kindFilter) return false;
      if (trackFilter !== "all" && getLearningTrack(t) !== trackFilter) return false;
      if (orgFilter !== "all" && t.source.org !== orgFilter) return false;
      if (diffFilter.length > 0 && !diffFilter.includes(t.difficulty_score)) return false;

      if (moduleFilter !== "all" && dataset.moduleByTaskId[t.id]?.id !== moduleFilter) {
        return false;
      }

      const st = progress.tasks[t.id]?.status ?? "unsolved";
      if (statusFilter !== "all" && st !== statusFilter) return false;

      if (onlyWithSolution && !t.solution.solution_md && !t.solution.has_official_solution) {
        return false;
      }

      if (q) {
        const customTitle = (progress.tasks[t.id]?.customTitle ?? "").toLowerCase();
        const hay = dataset.searchableTextById[t.id] ?? "";
        if (!hay.includes(q) && !customTitle.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortMode === "roadmap") {
      sorted.sort((a, b) => (roadmapIndexMap[a.id] ?? 9999) - (roadmapIndexMap[b.id] ?? 9999));
    } else if (sortMode === "diff_asc") {
      sorted.sort((a, b) => a.difficulty_score - b.difficulty_score);
    } else if (sortMode === "diff_desc") {
      sorted.sort((a, b) => b.difficulty_score - a.difficulty_score);
    } else if (sortMode === "unsolved_first") {
      const rank = (s: TaskStatus) => (s === "unsolved" ? 0 : s === "in_progress" ? 1 : s === "review" ? 2 : 3);
      sorted.sort((a, b) => {
        const sa = progress.tasks[a.id]?.status ?? "unsolved";
        const sb = progress.tasks[b.id]?.status ?? "unsolved";
        return rank(sa) - rank(sb) || (roadmapIndexMap[a.id] ?? 9999) - (roadmapIndexMap[b.id] ?? 9999);
      });
    }
    return sorted;
  }, [
    dataset,
    query,
    moduleFilter,
    trackFilter,
    kindFilter,
    diffFilter,
    orgFilter,
    statusFilter,
    onlyWithSolution,
    hideMocks,
    sortMode,
    progress.tasks,
    roadmapIndexMap,
  ]);

  if (!dataset) {
    return <div className="text-sm text-zinc-500">Загрузка сборника задач...</div>;
  }

  const visible = filtered.slice(0, limit);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Library className="h-6 w-6 text-indigo-500" />
            Сборник всех задач
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Найдено <strong className="text-zinc-900 dark:text-white">{filtered.length}</strong> из {dataset.tasks.length}
          </p>
        </div>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Сбросить фильтры
        </button>
      </div>

      {/* Поиск и фильтры */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-4 space-y-3.5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(60);
            }}
            placeholder="Поиск по названию, условию, источнику или тегам (например: CatBoost, Bayes, MAP@k)..."
            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 pl-9 pr-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 text-xs outline-none focus:border-indigo-500"
          >
            <option value="all">Все модули</option>
            {dataset.roadmap.modules.map((m) => (
              <option key={m.id} value={m.id}>
                Модуль {m.order}: {m.title.replace(/^Модуль \d+\.\s*/, "")}
              </option>
            ))}
          </select>

          <select
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value as LearningTrackKey | "all")}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 text-xs outline-none focus:border-indigo-500"
          >
            <option value="all">Все треки</option>
            {(Object.keys(LEARNING_TRACK_LABELS) as LearningTrackKey[]).map((k) => (
              <option key={k} value={k}>
                {LEARNING_TRACK_LABELS[k]}
              </option>
            ))}
          </select>

          <select
            value={orgFilter}
            onChange={(e) => setOrgFilter(e.target.value as SourceOrg | "all")}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 text-xs outline-none focus:border-indigo-500"
          >
            <option value="all">Все источники</option>
            {ALL_ORGS.map((o) => (
              <option key={o} value={o}>
                {o === "Т-Поколение" ? "Т-Банк (Т-Поколение)" : o}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TaskStatus | "all")}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 text-xs outline-none focus:border-indigo-500"
          >
            <option value="all">Все статусы</option>
            {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 text-xs outline-none focus:border-indigo-500"
          >
            <option value="roadmap">Сортировка: Роудмап</option>
            <option value="diff_asc">Сложность ↑</option>
            <option value="diff_desc">Сложность ↓</option>
            <option value="unsolved_first">Сначала нерешённые</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-zinc-200 dark:border-zinc-800/80 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-zinc-500 mr-1">
              <Filter className="h-3.5 w-3.5" /> Сложность:
            </span>
            {[1, 2, 3, 4, 5].map((d) => {
              const active = diffFilter.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDiff(d)}
                  className={`rounded-md border px-2 py-0.5 font-mono font-medium transition ${
                    active
                      ? "border-indigo-500 bg-indigo-600 text-white"
                      : "border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-zinc-500"
                  }`}
                >
                  {d}
                </button>
              );
            })}

            <span className="mx-1 text-zinc-400">|</span>

            <select
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value as "all" | "problem" | "contest_link")}
              className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 text-xs outline-none"
            >
              <option value="all">Все типы</option>
              <option value="problem">Только задачи</option>
              <option value="contest_link">Только контесты</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyWithSolution}
                onChange={(e) => setOnlyWithSolution(e.target.checked)}
                className="rounded border-zinc-400 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Есть разбор</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={hideMocks}
                onChange={(e) => setHideMocks(e.target.checked)}
                className="rounded border-zinc-400 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Скрыть пробники</span>
            </label>
          </div>
        </div>
      </section>

      {/* Список результатов */}
      <div className="space-y-2.5">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161d] p-8 text-center text-sm text-zinc-500">
            Ничего не найдено по текущим фильтрам.
          </div>
        ) : (
          visible.map((t) => {
            const st = getTaskProgress(t.id).status;
            const mod = dataset.moduleByTaskId[t.id];
            return (
              <Link
                key={t.id}
                to={`/task/${t.id}`}
                className="block rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#14161d] p-3.5 sm:p-4 hover:border-indigo-500/50 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-start gap-2">
                      <span className="text-sm sm:text-[15px] font-semibold leading-relaxed break-words">
                        <InlineMathText text={getEffectiveTitle(t)} />
                      </span>
                      {t.kind === "contest_link" && (
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 mt-1 text-indigo-400" />
                      )}
                      {t.is_mock_exam && (
                        <span className="shrink-0 mt-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-600 dark:text-amber-300">
                          Пробник
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <DifficultyBadge
                        score={t.difficulty_score}
                        reason={t.difficulty_reason}
                        estimatedFromUrl={t.difficulty_estimated_from_url}
                      />
                      <TrackBadge task={t} />
                      <span className="rounded bg-zinc-500/10 px-1.5 py-0.5 text-zinc-600 dark:text-zinc-400">
                        {t.source.org}
                      </span>
                      {mod && <span className="text-zinc-500">М{mod.order}</span>}
                      {t.needs_manual_title && <ManualTitleBadge />}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <StatusBadge status={st} />
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>

      {visible.length < filtered.length && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setLimit((n) => n + 60)}
            className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#14161d] px-5 py-2.5 text-sm font-medium hover:border-indigo-500 transition"
          >
            Показать ещё ({filtered.length - visible.length} осталось)
          </button>
        </div>
      )}
    </div>
  );
};

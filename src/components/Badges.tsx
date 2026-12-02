import React from "react";
import { AlertTriangle, CheckCircle2, Circle, Clock, RotateCcw } from "lucide-react";
import { LEARNING_TRACK_LABELS, STATUS_LABELS, getLearningTrack, type TaskItem, type TaskStatus } from "../types";

const DIFF_COLORS: Record<number, string> = {
  1: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  2: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
  3: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  4: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30",
  5: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
};

export const DifficultyBadge: React.FC<{
  score: number;
  reason?: string;
  estimatedFromUrl?: boolean;
}> = ({ score, reason, estimatedFromUrl }) => {
  const tooltip = estimatedFromUrl
    ? `${reason ? `${reason} ` : ""}Оценка сложности ориентировочная (условие доступно только после входа на платформу)`
    : reason || `Сложность ${score} из 5`;
  return (
    <span
      title={tooltip}
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium cursor-help ${
        DIFF_COLORS[score] ?? DIFF_COLORS[3]
      }`}
    >
      <span>Сложность {estimatedFromUrl ? `~${score}` : score}/5</span>
    </span>
  );
};

export const TrackBadge: React.FC<{ task: TaskItem }> = ({ task }) => {
  const key = getLearningTrack(task);
  const styles =
    key === "math"
      ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25"
      : key === "ml_coding"
      ? "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25"
      : "bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/25";
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${styles}`}>
      {LEARNING_TRACK_LABELS[key]}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: TaskStatus; compact?: boolean }> = ({ status, compact }) => {
  if (status === "solved") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {!compact && STATUS_LABELS.solved}
      </span>
    );
  }
  if (status === "in_progress") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
        <Clock className="h-3.5 w-3.5" />
        {!compact && STATUS_LABELS.in_progress}
      </span>
    );
  }
  if (status === "review") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-violet-500/15 px-2 py-0.5 text-xs font-medium text-violet-700 dark:text-violet-300">
        <RotateCcw className="h-3.5 w-3.5" />
        {!compact && STATUS_LABELS.review}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-zinc-500/10 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
      <Circle className="h-3.5 w-3.5" />
      {!compact && STATUS_LABELS.unsolved}
    </span>
  );
};

export const ManualTitleBadge: React.FC = () => (
  <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
    <AlertTriangle className="h-3 w-3" /> Уточнить название
  </span>
);

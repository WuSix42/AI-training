import React, { useEffect, useRef, useState } from "react";
import { Check, Cloud, CloudOff, Copy, Download, Eye, EyeOff, RefreshCw, Upload, X } from "lucide-react";
import { useApp } from "../context/AppContext";

export const SyncModal: React.FC = () => {
  const {
    isSyncModalOpen,
    setIsSyncModalOpen,
    token,
    gistId,
    syncStatus,
    syncError,
    progress,
    syncWithGist,
    disconnectGist,
    importProgressJson,
  } = useApp();

  const [tokenInput, setTokenInput] = useState(token);
  const [gistInput, setGistInput] = useState(gistId);
  const [showToken, setShowToken] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [localMsg, setLocalMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSyncModalOpen) {
      setTokenInput(token);
      setGistInput(gistId);
      setLocalMsg(null);
    }
  }, [isSyncModalOpen, token, gistId]);

  if (!isSyncModalOpen) return null;

  const handleSaveAndSync = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalMsg(null);
    await syncWithGist(tokenInput, gistInput);
  };

  const handleCopyGistId = async () => {
    const val = gistInput || gistId;
    if (!val) return;
    await navigator.clipboard.writeText(val);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ai-olymp-progress.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      const { importedCount } = importProgressJson(txt);
      setLocalMsg(`Импортировано и объединено записей: ${importedCount}`);
    } catch {
      setLocalMsg("Ошибка чтения JSON-файла бэкапа.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={() => setIsSyncModalOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#14161d] p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Cloud className="h-5 w-5 text-indigo-500" />
              Синхронизация (GitHub Gist)
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Offline-first: все изменения мгновенно сохраняются в localStorage и улетают в приватный Gist.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsSyncModalOpen(false)}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSaveAndSync} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              GitHub Personal Access Token
            </label>
            <div className="relative">
              <input
                type={showToken ? "text" : "password"}
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="ghp_..."
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 pr-10 text-sm outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                title={showToken ? "Скрыть токен" : "Показать токен"}
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              Используйте Classic PAT с единственным правом <code className="font-mono text-indigo-400">gist</code>. Токен хранится только в <code className="font-mono">localStorage</code> этого браузера.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Gist ID (опционально)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={gistInput}
                onChange={(e) => setGistInput(e.target.value)}
                placeholder="Оставьте пустым для автопоиска или создания нового secret Gist"
                className="min-w-0 flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-sm font-mono outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleCopyGistId}
                disabled={!(gistInput || gistId)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40"
                title="Скопировать Gist ID"
              >
                {copiedId ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                <span className="hidden sm:inline">Копировать</span>
              </button>
            </div>
          </div>

          {/* Статус и ошибки */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-3 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">Текущий статус:</span>
              <span className="font-medium">
                {syncStatus === "synced" && <span className="text-emerald-500">Синхронизировано</span>}
                {syncStatus === "syncing" && <span className="text-indigo-400">Синхронизация...</span>}
                {syncStatus === "local" && <span className="text-zinc-400">Только локально</span>}
                {syncStatus === "error" && <span className="text-rose-500">Ошибка синхронизации</span>}
              </span>
            </div>
            {progress.lastSyncedAt && (
              <div className="flex items-center justify-between text-zinc-500">
                <span>Последняя синхронизация:</span>
                <span className="font-mono">{new Date(progress.lastSyncedAt).toLocaleString("ru-RU")}</span>
              </div>
            )}
            {syncError && <p className="pt-1 text-rose-500 font-medium">{syncError}</p>}
            {localMsg && <p className="pt-1 text-emerald-500 font-medium">{localMsg}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={!tokenInput.trim() || syncStatus === "syncing"}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-40"
            >
              <RefreshCw className={`h-4 w-4 ${syncStatus === "syncing" ? "animate-spin" : ""}`} />
              Синхронизировать
            </button>

            {token && (
              <button
                type="button"
                onClick={() => {
                  disconnectGist();
                  setTokenInput("");
                  setGistInput("");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <CloudOff className="h-4 w-4" /> Отключить
              </button>
            )}
          </div>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 dark:border-zinc-800 pt-4">
          <span className="text-xs text-zinc-500">Локальный бэкап ({Object.keys(progress.tasks).length} записей)</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <Download className="h-3.5 w-3.5" /> Экспорт JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <Upload className="h-3.5 w-3.5" /> Импорт JSON
            </button>
            <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          </div>
        </div>
      </div>
    </div>
  );
};

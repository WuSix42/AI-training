import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ProgressData, SyncStatus, TaskItem, TaskProgressRecord } from "../types";
import { loadDataset, type DatasetBundle } from "../utils/dataLoader";
import {
  createEmptyProgress,
  createProgressGist,
  fetchProgressGist,
  findExistingProgressGist,
  loadGistCredentials,
  loadLocalProgress,
  mergeProgress,
  patchProgressGist,
  saveGistCredentials,
  saveLocalProgress,
} from "../utils/gistSync";

interface AppContextValue {
  dataset: DatasetBundle | null;
  datasetLoading: boolean;
  datasetError: string | null;
  theme: "dark" | "light";
  toggleTheme: () => void;
  progress: ProgressData;
  getTaskProgress: (taskId: string) => TaskProgressRecord;
  getEffectiveTitle: (task: TaskItem) => string;
  updateTaskProgress: (
    taskId: string,
    patch: Partial<Pick<TaskProgressRecord, "status" | "note" | "customTitle">>
  ) => void;
  getChecklistChecked: (itemId: string) => boolean;
  toggleChecklistItem: (itemId: string) => void;
  token: string;
  gistId: string;
  syncStatus: SyncStatus;
  syncError: string | null;
  isSyncModalOpen: boolean;
  setIsSyncModalOpen: (open: boolean) => void;
  syncWithGist: (overrideToken?: string, overrideGistId?: string) => Promise<void>;
  disconnectGist: () => void;
  importProgressJson: (jsonText: string) => { importedCount: number };
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dataset, setDataset] = useState<DatasetBundle | null>(null);
  const [datasetLoading, setDatasetLoading] = useState(true);
  const [datasetError, setDatasetError] = useState<string | null>(null);

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      return localStorage.getItem("ai-olymp-theme") === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  const [progress, setProgress] = useState<ProgressData>(() => loadLocalProgress());
  const progressRef = useRef<ProgressData>(progress);
  progressRef.current = progress;

  const initialCreds = loadGistCredentials();
  const [token, setToken] = useState(initialCreds.token);
  const [gistId, setGistId] = useState(initialCreds.gistId);
  const tokenRef = useRef(token);
  const gistIdRef = useRef(gistId);
  tokenRef.current = token;
  gistIdRef.current = gistId;

  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    initialCreds.token ? "synced" : "local"
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  const debounceTimerRef = useRef<number | null>(null);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      const root = document.documentElement;
      if (next === "dark") root.classList.add("dark");
      else root.classList.remove("dark");
      try {
        localStorage.setItem("ai-olymp-theme", next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const syncWithGist = useCallback(
    async (overrideToken?: string, overrideGistId?: string) => {
      const activeToken = (overrideToken ?? tokenRef.current).trim();
      let activeGistId = (overrideGistId ?? gistIdRef.current).trim();

      if (!activeToken) {
        setSyncStatus("local");
        setSyncError(null);
        return;
      }

      setSyncStatus("syncing");
      setSyncError(null);

      try {
        if (!activeGistId) {
          const foundId = await findExistingProgressGist(activeToken);
          if (foundId) {
            activeGistId = foundId;
          } else {
            const newData: ProgressData = {
              ...progressRef.current,
              lastSyncedAt: new Date().toISOString(),
            };
            const createdId = await createProgressGist(activeToken, newData);
            activeGistId = createdId;
            setToken(activeToken);
            setGistId(activeGistId);
            saveGistCredentials(activeToken, activeGistId);
            setProgress(newData);
            saveLocalProgress(newData);
            setSyncStatus("synced");
            return;
          }
        }

        const remote = await fetchProgressGist(activeToken, activeGistId);
        const merged = mergeProgress(progressRef.current, remote);
        await patchProgressGist(activeToken, activeGistId, merged);

        setToken(activeToken);
        setGistId(activeGistId);
        saveGistCredentials(activeToken, activeGistId);
        setProgress(merged);
        saveLocalProgress(merged);
        setSyncStatus("synced");
      } catch (err) {
        setSyncStatus("error");
        setSyncError(err instanceof Error ? err.message : "Ошибка синхронизации с GitHub Gist");
      }
    },
    []
  );

  // Загрузка данных (tasks.json + roadmap.json) и стартовая синхронизация
  useEffect(() => {
    let alive = true;
    loadDataset()
      .then((bundle) => {
        if (!alive) return;
        setDataset(bundle);
        setDatasetLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setDatasetError(err instanceof Error ? err.message : "Не удалось загрузить базу задач");
        setDatasetLoading(false);
      });

    if (initialCreds.token) {
      void syncWithGist(initialCreds.token, initialCreds.gistId);
    }

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const schedulePatch = useCallback((nextData: ProgressData) => {
    const t = tokenRef.current.trim();
    const g = gistIdRef.current.trim();
    if (!t || !g) {
      setSyncStatus("local");
      return;
    }

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    setSyncStatus("syncing");
    setSyncError(null);

    debounceTimerRef.current = window.setTimeout(async () => {
      try {
        const stamped: ProgressData = {
          ...progressRef.current,
          lastSyncedAt: new Date().toISOString(),
        };
        await patchProgressGist(t, g, stamped);
        setProgress(stamped);
        saveLocalProgress(stamped);
        setSyncStatus("synced");
      } catch (err) {
        setSyncStatus("error");
        setSyncError(err instanceof Error ? err.message : "Ошибка отправки изменений в Gist");
      }
      void nextData;
    }, 1500);
  }, []);

  const getTaskProgress = useCallback(
    (taskId: string): TaskProgressRecord => {
      return (
        progress.tasks[taskId] ?? {
          status: "unsolved",
          note: "",
          updatedAt: "",
        }
      );
    },
    [progress.tasks]
  );

  const getEffectiveTitle = useCallback(
    (task: TaskItem): string => {
      const custom = progress.tasks[task.id]?.customTitle?.trim();
      return custom || task.title;
    },
    [progress.tasks]
  );

  const updateTaskProgress = useCallback(
    (
      taskId: string,
      patch: Partial<Pick<TaskProgressRecord, "status" | "note" | "customTitle">>
    ) => {
      const cur = progressRef.current;
      const prevRec = cur.tasks[taskId] ?? {
        status: "unsolved" as const,
        note: "",
        updatedAt: "",
      };
      const updatedRec: TaskProgressRecord = {
        ...prevRec,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      const next: ProgressData = {
        ...cur,
        tasks: {
          ...cur.tasks,
          [taskId]: updatedRec,
        },
      };
      setProgress(next);
      saveLocalProgress(next);
      schedulePatch(next);
    },
    [schedulePatch]
  );

  const getChecklistChecked = useCallback(
    (itemId: string): boolean => Boolean(progress.textbookChecklist?.[itemId]?.checked),
    [progress.textbookChecklist]
  );

  const toggleChecklistItem = useCallback(
    (itemId: string) => {
      const cur = progressRef.current;
      const prevMap = cur.textbookChecklist ?? {};
      const prevChecked = Boolean(prevMap[itemId]?.checked);
      const next: ProgressData = {
        ...cur,
        textbookChecklist: {
          ...prevMap,
          [itemId]: {
            checked: !prevChecked,
            updatedAt: new Date().toISOString(),
          },
        },
      };
      setProgress(next);
      saveLocalProgress(next);
      schedulePatch(next);
    },
    [schedulePatch]
  );

  const disconnectGist = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    setToken("");
    setGistId("");
    saveGistCredentials("", "");
    setSyncStatus("local");
    setSyncError(null);
  }, []);

  const importProgressJson = useCallback(
    (jsonText: string) => {
      const parsed = JSON.parse(jsonText) as Partial<ProgressData>;
      const incoming: ProgressData = {
        ...createEmptyProgress(),
        lastSyncedAt: parsed.lastSyncedAt ?? null,
        tasks: parsed.tasks && typeof parsed.tasks === "object" ? parsed.tasks : {},
        textbookChecklist:
          parsed.textbookChecklist && typeof parsed.textbookChecklist === "object"
            ? parsed.textbookChecklist
            : {},
      };
      const merged = mergeProgress(progressRef.current, incoming);
      setProgress(merged);
      saveLocalProgress(merged);
      schedulePatch(merged);
      return { importedCount: Object.keys(incoming.tasks).length };
    },
    [schedulePatch]
  );

  return (
    <AppContext.Provider
      value={{
        dataset,
        datasetLoading,
        datasetError,
        theme,
        toggleTheme,
        progress,
        getTaskProgress,
        getEffectiveTitle,
        updateTaskProgress,
        getChecklistChecked,
        toggleChecklistItem,
        token,
        gistId,
        syncStatus,
        syncError,
        isSyncModalOpen,
        setIsSyncModalOpen,
        syncWithGist,
        disconnectGist,
        importProgressJson,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

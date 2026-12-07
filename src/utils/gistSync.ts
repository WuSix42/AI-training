import type { ProgressData, TaskProgressRecord, TextbookChecklistProgress } from "../types";

export const PROGRESS_STORAGE_KEY = "ai-olymp-progress-v1";
export const GIST_TOKEN_KEY = "ai-olymp-gist-token";
export const GIST_ID_KEY = "ai-olymp-gist-id";
export const GIST_FILENAME = "ai-olymp-progress.json";

function normalizeChecklist(
  raw: unknown
): Record<string, TextbookChecklistProgress> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const result: Record<string, TextbookChecklistProgress> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v && typeof v === "object") {
      const rec = v as Partial<TextbookChecklistProgress>;
      result[k] = {
        checked: Boolean(rec.checked),
        updatedAt: typeof rec.updatedAt === "string" ? rec.updatedAt : "",
      };
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

export function createEmptyProgress(): ProgressData {
  return {
    schemaVersion: 1,
    lastSyncedAt: null,
    tasks: {},
    textbookChecklist: {},
  };
}

export function loadLocalProgress(): ProgressData {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressData>;
    return {
      schemaVersion: 1,
      lastSyncedAt: parsed.lastSyncedAt ?? null,
      tasks: parsed.tasks && typeof parsed.tasks === "object" ? parsed.tasks : {},
      textbookChecklist: normalizeChecklist(parsed.textbookChecklist) ?? {},
    };
  } catch {
    return createEmptyProgress();
  }
}

export function saveLocalProgress(data: ProgressData): void {
  localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(data));
}

export function loadGistCredentials(): { token: string; gistId: string } {
  return {
    token: localStorage.getItem(GIST_TOKEN_KEY) ?? "",
    gistId: localStorage.getItem(GIST_ID_KEY) ?? "",
  };
}

export function saveGistCredentials(token: string, gistId: string): void {
  if (token.trim()) localStorage.setItem(GIST_TOKEN_KEY, token.trim());
  else localStorage.removeItem(GIST_TOKEN_KEY);

  if (gistId.trim()) localStorage.setItem(GIST_ID_KEY, gistId.trim());
  else localStorage.removeItem(GIST_ID_KEY);
}

/**
 * По-задачное слияние по метке времени updatedAt (побеждает более свежая запись).
 */
export function mergeProgress(local: ProgressData, remote: ProgressData): ProgressData {
  const mergedTasks: Record<string, TaskProgressRecord> = {};
  const allIds = new Set([...Object.keys(local.tasks), ...Object.keys(remote.tasks)]);

  for (const tid of allIds) {
    const l = local.tasks[tid];
    const r = remote.tasks[tid];
    if (l && !r) {
      mergedTasks[tid] = l;
    } else if (!l && r) {
      mergedTasks[tid] = r;
    } else if (l && r) {
      const lt = Date.parse(l.updatedAt || "") || 0;
      const rt = Date.parse(r.updatedAt || "") || 0;
      mergedTasks[tid] = rt > lt ? r : l;
    }
  }

  const mergedChecklist: Record<string, TextbookChecklistProgress> = {};
  const localChecklist = local.textbookChecklist ?? {};
  const remoteChecklist = remote.textbookChecklist ?? {};
  const allCheckIds = new Set([
    ...Object.keys(localChecklist),
    ...Object.keys(remoteChecklist),
  ]);

  for (const cid of allCheckIds) {
    const l = localChecklist[cid];
    const r = remoteChecklist[cid];
    if (l && !r) {
      mergedChecklist[cid] = l;
    } else if (!l && r) {
      mergedChecklist[cid] = r;
    } else if (l && r) {
      const lt = Date.parse(l.updatedAt || "") || 0;
      const rt = Date.parse(r.updatedAt || "") || 0;
      mergedChecklist[cid] = rt > lt ? r : l;
    }
  }

  return {
    schemaVersion: 1,
    lastSyncedAt: new Date().toISOString(),
    tasks: mergedTasks,
    textbookChecklist: mergedChecklist,
  };
}

function formatGithubError(status: number, bodyText: string): string {
  if (status === 401) return "HTTP 401: Неверный или просроченный GitHub PAT токен.";
  if (status === 403) return "HTTP 403: Нет прав `gist` у токена или превышен лимит API.";
  if (status === 404) return "HTTP 404: Gist не найден (проверьте Gist ID и права токена).";
  return `HTTP ${status}: ${bodyText.slice(0, 140)}`;
}

async function ghFetch(url: string, token: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token.trim()}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(formatGithubError(res.status, text));
  }
  return res;
}

export async function findExistingProgressGist(token: string): Promise<string | null> {
  const res = await ghFetch("https://api.github.com/gists?per_page=100", token);
  const gists = (await res.json()) as Array<{ id: string; files: Record<string, unknown> }>;
  const match = gists.find((g) => g.files && GIST_FILENAME in g.files);
  return match ? match.id : null;
}

export async function createProgressGist(token: string, progress: ProgressData): Promise<string> {
  const res = await ghFetch("https://api.github.com/gists", token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      description: "AI Olymp Prep — прогресс подготовки к ВсОШ по ИИ",
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(progress, null, 2),
        },
      },
    }),
  });
  const created = (await res.json()) as { id: string };
  return created.id;
}

export async function fetchProgressGist(token: string, gistId: string): Promise<ProgressData> {
  const res = await ghFetch(`https://api.github.com/gists/${gistId.trim()}`, token);
  const gist = (await res.json()) as {
    files?: Record<string, { content?: string; truncated?: boolean; raw_url?: string }>;
  };
  const file = gist.files?.[GIST_FILENAME];
  if (!file) {
    return createEmptyProgress();
  }
  let content = file.content ?? "";
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url);
    content = await rawRes.text();
  }
  if (!content.trim()) return createEmptyProgress();
  const parsed = JSON.parse(content) as Partial<ProgressData>;
  return {
    schemaVersion: 1,
    lastSyncedAt: parsed.lastSyncedAt ?? null,
    tasks: parsed.tasks && typeof parsed.tasks === "object" ? parsed.tasks : {},
    textbookChecklist: normalizeChecklist(parsed.textbookChecklist) ?? {},
  };
}

export async function patchProgressGist(token: string, gistId: string, progress: ProgressData): Promise<void> {
  await ghFetch(`https://api.github.com/gists/${gistId.trim()}`, token, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(progress, null, 2),
        },
      },
    }),
  });
}

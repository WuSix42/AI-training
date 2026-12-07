import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  BookOpen,
  Cloud,
  CloudAlert,
  CloudOff,
  GraduationCap,
  LayoutDashboard,
  Library,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Sun,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { SyncModal } from "./SyncModal";

const NAV_ITEMS = [
  { to: "/", label: "Обзор", icon: LayoutDashboard, end: true },
  { to: "/textbook", label: "Учебник", icon: GraduationCap, end: false },
  { to: "/roadmap", label: "Роудмап", icon: BookOpen, end: false },
  { to: "/catalog", label: "Сборник", icon: Library, end: false },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme, toggleTheme, syncStatus, syncError, setIsSyncModalOpen } = useApp();
  const [collapsed, setCollapsed] = useState(false);

  const renderSyncPill = (compact = false) => {
    let icon = <CloudOff className="h-3.5 w-3.5 text-zinc-400" />;
    let label = "Локально";
    let cls = "border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300";

    if (syncStatus === "syncing") {
      icon = <RefreshCw className="h-3.5 w-3.5 animate-spin text-indigo-400" />;
      label = "Сохранение...";
      cls = "border-indigo-500/40 bg-indigo-500/10 text-indigo-500 dark:text-indigo-300";
    } else if (syncStatus === "synced") {
      icon = <Cloud className="h-3.5 w-3.5 text-emerald-500" />;
      label = "Синхронизировано";
      cls = "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    } else if (syncStatus === "error") {
      icon = <CloudAlert className="h-3.5 w-3.5 text-rose-500" />;
      label = "Ошибка";
      cls = "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300";
    }

    return (
      <button
        type="button"
        onClick={() => setIsSyncModalOpen(true)}
        title={syncError || label}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition hover:opacity-85 ${cls}`}
      >
        {icon}
        {(!compact || syncStatus === "error") && <span className="truncate">{label}</span>}
      </button>
    );
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-zinc-50 dark:bg-[#0d0e12] text-zinc-900 dark:text-zinc-100">
      {/* Сворачиваемый левый сайдбар (Desktop) */}
      <aside
        className={`hidden md:flex md:flex-col shrink-0 border-r border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#11131a] transition-all duration-200 sticky top-0 h-screen ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-zinc-200 dark:border-zinc-800/80">
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-xs font-bold text-white">
                  AI
                </span>
                <span className="truncate">AI Olymp Prep</span>
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-500 truncate">ВсОШ ИИ · Регион и Финал</div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 mx-auto md:mx-0"
            title={collapsed ? "Развернуть меню" : "Свернуть меню"}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={label}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100"
                } ${collapsed ? "justify-center px-0" : ""}`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800/80 space-y-2">
          {!collapsed ? (
            <div className="flex items-center justify-between gap-2">
              {renderSyncPill(false)}
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 p-1.5 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                title={theme === "dark" ? "Светлая тема" : "Тёмная тема"}
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSyncModalOpen(true)}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                title="Синхронизация Gist"
              >
                <Menu className="h-4 w-4 hidden" />
                <Cloud className={`h-4 w-4 ${syncStatus === "synced" ? "text-emerald-500" : syncStatus === "error" ? "text-rose-500" : "text-zinc-400"}`} />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                title="Сменить тему"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Верхняя шапка (Mobile) */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800/80 bg-white/90 dark:bg-[#11131a]/90 backdrop-blur px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-xs font-bold text-white">
            AI
          </span>
          <span className="text-sm font-semibold truncate">AI Olymp Prep</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {renderSyncPill(false)}
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 p-1.5 text-zinc-600 dark:text-zinc-300"
            title="Сменить тему"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Основной контент */}
      <main className="min-w-0 flex-1 pb-20 md:pb-10">
        <div className="mx-auto max-w-5xl px-3.5 py-5 sm:px-6 sm:py-7">{children}</div>
      </main>

      {/* Нижняя навигация (Mobile Bottom Nav) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-zinc-200 dark:border-zinc-800/80 bg-white/95 dark:bg-[#11131a]/95 backdrop-blur py-1.5 px-2">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                isActive ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-500 dark:text-zinc-400"
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <SyncModal />
    </div>
  );
};

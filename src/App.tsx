import React from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider, useApp } from "./context/AppContext";
import { Layout } from "./components/Layout";
import { DashboardPage } from "./pages/DashboardPage";
import { RoadmapPage } from "./pages/RoadmapPage";
import { CatalogPage } from "./pages/CatalogPage";
import { TaskPage } from "./pages/TaskPage";
import { TextbookPage } from "./pages/TextbookPage";

const AppRoutes: React.FC = () => {
  const { datasetError } = useApp();

  if (datasetError) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-500">
        Ошибка загрузки данных: {datasetError}
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/textbook" element={<TextbookPage />} />
      <Route path="/roadmap" element={<RoadmapPage />} />
      <Route path="/catalog" element={<CatalogPage />} />
      <Route path="/task/:taskId" element={<TaskPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export const App: React.FC = () => {
  return (
    <HashRouter>
      <AppProvider>
        <Layout>
          <AppRoutes />
        </Layout>
      </AppProvider>
    </HashRouter>
  );
};

export default App;

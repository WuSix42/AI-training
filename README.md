# AI Olymp Prep — Платформа подготовки к ВсОШ по ИИ

Персональная база олимпиадных задач, математических домашних заданий, ML-ноутбуков и контестов (`283` задания в `8` модулях и `24` уроках) с синхронизацией прогресса через приватный GitHub Gist.

---

## 1. Локальный запуск

Требуется **Node.js 20+** и `npm`. Если Node.js не добавлен в глобальный `PATH` (например, используется поставка Visual Studio на Windows):

```powershell
$env:PATH = "C:\Program Files\Microsoft Visual Studio\2022\Community\MSBuild\Microsoft\VisualStudio\NodeJs;$env:PATH"
npm install
npm run dev
```

Для проверки финальной статической сборки:

```powershell
npm run build
npm run preview
```

---

## 2. Деплой на GitHub Pages

Репозиторий настроен на автоматическую публикацию из ветки `main` через [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) (в `vite.config.ts` указано `base: './'`, а роутинг использует `HashRouter`).

1. Создайте репозиторий на GitHub и запушьте проект в ветку `main` (вместе с `package-lock.json`, `src/` и `public/`, папки `raw_materials/` и `pipeline/` исключены через `.gitignore`).
2. Откройте в репозитории **Settings → Pages**.
3. В разделе **Build and deployment → Source** выберите **GitHub Actions**.
4. После завершения workflow «Deploy AI Olymp Prep to GitHub Pages» сайт будет доступен по адресу `https://<username>.github.io/<repo>/`.

---

## 3. Синхронизация прогресса через GitHub Gist

Прогресс (`status`, заметки `note`, пользовательские названия контестов `customTitle`) сохраняется мгновенно в `localStorage`, а между устройствами (ПК и телефон) синхронизируется через приватный файл `ai-olymp-progress.json` на GitHub Gist по принципу «кто новее по `updatedAt`».

### Как выпустить Classic Personal Access Token (PAT) с минимальными правами

1. Откройте на GitHub: **Settings → Developer settings → Personal access tokens → Tokens (classic)**.
2. Нажмите **Generate new token (classic)**.
3. Укажите название (например, `ai-olymp-prep-sync`) и срок действия.
4. Отметьте **единственную** галочку **`gist`** (*Create gists*) — остальные права **не нужны**.
5. Нажмите **Generate token** и скопируйте токен `ghp_...`.

### Настройка в приложении

1. Нажмите на индикатор **«Локально»** в сайдбаре (или в верхней панели на телефоне).
2. Вставьте токен `ghp_...` и нажмите **«Синхронизировать»**:
   - На первом устройстве поле `Gist ID` оставьте пустым — приложение само найдёт существующий `ai-olymp-progress.json` или создаст новый **приватный (secret)** Gist.
   - На втором устройстве вставьте тот же токен и (опционально) скопированный **Gist ID**.
3. Для дополнительного локального бэкапа в окне синхронизации есть кнопки **«Экспорт JSON»** и **«Импорт JSON»**.

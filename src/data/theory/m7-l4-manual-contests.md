# Модуль 7 · Урок 4. Дополнительные контесты (уточнить тему)

## Суть за 30 секунд
В этот вспомогательный урок вынесены 4 внешние ссылки из `contests.txt` с непрозрачными URL (`needs_manual_title: true`: `новое-соревнование-74` на StackMoreLayers и 3 приватных инвайт-контеста на Kaggle). Автоматический скрапинг при сборке не использовался; перед решением откройте ссылку в браузере, определите домен/метрику и при желании перенесите задачу в профильный модуль.

## Главные формулы и свойства
- Алгоритм быстрой разведки неизвестного контеста за 5 минут:
  1. Проверить тип таргета и целевую метрику (`Classification`: ROC-AUC / LogLoss / F1; `Regression`: RMSE / MAE / R²; `Ranking`: MAP@k / NDCG).
  2. Оценить размер `train` vs `test`, наличие общих групп (`user_id`, `session_id`) или временной оси (`timestamp`).
  3. Снять число уникальных и пересечение категорий в `train` и `test` до построения CV.

## Типовые ловушки на олимпиадах
1. Приватная ссылка Kaggle `/t/...` может требовать подтверждения правил соревнования или быть закрыта архивом после окончания семестра.
2. Не начинайте обучение тяжёлых нейросетей до проверки базовой схемы валидации и `sample_submission.csv`.

## Минимальный шаблон кода на Python
```python
import pandas as pd

def quick_contest_recon(train_path: str, test_path: str, sub_path: str, target_col: str):
    tr, te, sub = pd.read_csv(train_path), pd.read_csv(test_path), pd.read_csv(sub_path)
    print(f"train={tr.shape}, test={te.shape}, sub={sub.shape}")
    print("target summary:
", tr[target_col].describe(include="all"))
    print("nulls in test top-5:
", te.isna().sum().sort_values(ascending=False).head(5))
```

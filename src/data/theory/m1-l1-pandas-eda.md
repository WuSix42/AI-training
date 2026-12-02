# Модуль 1 · Урок 1. Pandas EDA, очистка и табличные признаки

## Суть за 30 секунд
На олимпиадах 80% табличных задач проигрываются не на архитектуре модели, а на «грязных» данных: строковых артефактах, пропущенных ключах, дублях событий и плоских координатах. Сильный базовый пайплайн превращает сырые логи и координаты в плотные групповые статистики (`groupby`, `agg`, квантили, лаги) и проверяет инварианты таблиц до обучения первой модели.

## Главные формулы и свойства
- **Сглаженное кодирование счётчиков (Target / Frequency):** чтобы редкие категории не взрывали дисперсию, оценка сглаживается априорным средним:
  $$\hat{\mu}_c = \frac{\sum_{i \in c} y_i + \alpha \bar{y}}{n_c + \alpha}.$$
- **Расстояние на сфере (гаверсинус) между точками $(\varphi_1, \lambda_1)$ и $(\varphi_2, \lambda_2)$:**
  $$d = 2R \arcsin\sqrt{\sin^2\frac{\Delta\varphi}{2} + \cos\varphi_1\cos\varphi_2\sin^2\frac{\Delta\lambda}{2}}, \quad R \approx 6371\text{ км}.$$
- **Циклическое кодирование времени** с периодом $T$ (час $T=24$, день недели $T=7$): $\sin(2\pi t/T)$ и $\cos(2\pi t/T)$ сохраняют близость $23:59$ и $00:01$.

## Типовые ловушки на олимпиадах
1. **Неявные дубли и разный регистр ID/текста:** `strip().lower()` и нормализация ё/е обязательны до любых `merge` и `nunique`.
2. **Утечка при генерации групповых признаков:** глобальные статистики по `target` (`groupby().mean()`) нужно считать строго внутри фолда train (Out-Of-Fold), иначе валидация завышена.
3. **Забытый порядок сортировки перед лагами:** `groupby(...).shift(1)` без предварительного `.sort_values(['user_id', 'ts'])` перемешивает будущее и прошлое.
4. **Индексная арифметика:** после фильтрации `df[mask]` делайте `.reset_index(drop=True)` или выравнивайте по индексу явно перед склейкой с NumPy-массивами.

## Минимальный шаблон кода на Python
```python
import numpy as np
import pandas as pd

def build_tabular_features(df: pd.DataFrame, group_col: str, ts_col: str) -> pd.DataFrame:
    df = df.sort_values([group_col, ts_col]).reset_index(drop=True)
    agg = df.groupby(group_col).agg(
        cnt=("val", "size"),
        mean_val=("val", "mean"),
        std_val=("val", "std"),
        q90_val=("val", lambda s: np.nanpercentile(s, 90)),
    ).reset_index()
    df["dt_prev"] = df.groupby(group_col)[ts_col].diff().dt.total_seconds().fillna(-1)
    hour = df[ts_col].dt.hour + df[ts_col].dt.minute / 60.0
    df["hour_sin"] = np.sin(2 * np.pi * hour / 24.0)
    df["hour_cos"] = np.cos(2 * np.pi * hour / 24.0)
    return df.merge(agg, on=group_col, how="left")
```

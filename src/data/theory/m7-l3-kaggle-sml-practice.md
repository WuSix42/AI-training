# Модуль 7 · Урок 3. Практикум открытых контестов Kaggle и StackMoreLayers

## Суть за 30 секунд
Скорость на туре решает всё: за первые 20 минут вы должны уметь поднять рабочий end-to-end скрипт `load -> CV -> baseline -> OOF score -> submission.csv` и сразу проверить формат посылки. Этот блок из 10 соревнований предназначен для наработки автоматизма: быстрых проверок гипотез и ведения чистого лога экспериментов `OOF score -> action`.

## Главные формулы и свойства
- **Дисциплина гипотез (правило одного изменения):** меняйте только один компонент за шаг (фича / модель / постпроцессинг), фиксируя `seed` и схему фолдов, чтобы точно знать прирост `Δ CV`.
- **Блендинг разнородных семейств моделей:** веса $w_k \ge 0, \sum w_k = 1$ подбираются по OOF-прогнозам (или обучается мета-модель Ridge / LogisticRegression на OOF-стеке).

## Типовые ловушки на олимпиадах
1. **Погоня за паблик-лидербордом вместо CV:** переобучение на 20–30% Public приводит к падению на Private-shakeup.
2. **Битый формат посылки:** несовпадение `id`, порядка строк, `NaN`, или `predict` вместо `predict_proba` (проверяйте `.shape`, `.isna().sum()` и диапазон перед отправкой).
3. **Слишком тяжёлый перебор без сохранённого baseline:** сначала получите валидный сабмит простой модели (CatBoost / LightGBM с дефолтами), потом усложняйте.

## Минимальный шаблон кода на Python
```python
import numpy as np
import pandas as pd
from scipy.optimize import minimize

def optimize_oof_blend(oof_preds: list[np.ndarray], y_true: np.ndarray, metric_fn):
    k = len(oof_preds)
    M = np.column_stack(oof_preds)
    def loss(w):
        w = np.maximum(w, 0); w /= w.sum() + 1e-12
        return metric_fn(y_true, M @ w)
    res = minimize(loss, np.full(k, 1.0 / k), bounds=[(0, 1)] * k)
    w = res.x / res.x.sum()
    return w, float(res.fun)
```

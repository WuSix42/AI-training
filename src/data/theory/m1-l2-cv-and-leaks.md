# Модуль 1 · Урок 2. Кросс-валидация, утечки и сдвиг распределения

## Суть за 30 секунд
На малых и шумных данных одно разбиение `train_test_split` с разными `random_state` легко меняет местами две модели. Выбор схемы валидации (`KFold`, `StratifiedKFold`, `GroupKFold`, `TimeSeriesSplit`) должен зеркалить то, как устроен реальный закрытый `test`, иначе любая утечка из будущего или общих групп превратит локальный скор в самообман.

## Главные формулы и свойства
- **Дисперсия среднего по $K$ фолдам:** при малом размере выборки оценка ошибки по одному split имеет стандартную ошибку $\sim \sigma / \sqrt{n_{\text{val}}}$, а $K$-fold снижает дисперсию оценки и даёт диагностику устойчивости $\mu \pm s_{\text{fold}}$.
- **Adversarial Validation (проверка сдвига домена $P_{\text{train}}(X) \ne P_{\text{test}}(X)$):** обучаем бинарный классификатор отличать `train` ($y=0$) от `test` ($y=1$). Если $\text{ROC-AUC} \gg 0.5$, распределения сдвинуты, а топ-признаки по важности показывают утечку (например, `id`, время сбора или камеру).
- **Спектральная инвариантность при перестановке строк/столбцов:** для матрицы расстояний/корреляций $A$ и матрицы перестановки $P$ выполнено $\operatorname{spec}(P A P^{\mathsf{T}}) = \operatorname{spec}(A)$ — собственные значения выдают изоморфные/утекшие таблицы.

## Типовые ловушки на олимпиадах
1. **Случайный `KFold` на временных рядах и сессиях:** объекты одного пользователя или будущие транзакции попадают в train и предсказывают прошлое в valid.
2. **Утечка препроцессинга:** `StandardScaler().fit(X)` или `TfidfVectorizer().fit(X)` до разбиения на фолды подглядывает статистики валидации.
3. **Игнорирование `std` по фолдам:** модель со средним $0.81 \pm 0.05$ рискованнее модели $0.805 \pm 0.004$.

## Минимальный шаблон кода на Python
```python
import numpy as np
from sklearn.model_selection import StratifiedKFold, GroupKFold
from sklearn.metrics import roc_auc_score

def cross_val_oof(model_fn, X, y, groups=None, n_splits=5, seed=42):
    cv = GroupKFold(n_splits=n_splits) if groups is not None else StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=seed)
    oof = np.zeros(len(y), dtype=float)
    scores = []
    for tr_idx, va_idx in cv.split(X, y, groups):
        model = model_fn()
        model.fit(X.iloc[tr_idx], y.iloc[tr_idx])
        pred = model.predict_proba(X.iloc[va_idx])[:, 1]
        oof[va_idx] = pred
        scores.append(roc_auc_score(y.iloc[va_idx], pred))
    return oof, float(np.mean(scores)), float(np.std(scores))
```

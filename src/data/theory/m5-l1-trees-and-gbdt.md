# Модуль 5 · Урок 1. Решающие деревья, критерий Джини и CatBoost

## Суть за 30 секунд
На олимпиадах по табличному ML градиентный бустинг (CatBoost / LightGBM / XGBoost) — главная рабочая лошадка, а в задачах `ml_coding` часто просят с нуля написать быстрый $O(n)$ перебор оптимального сплита по критерию Джини или дисперсии. Если не обновлять счётчики скользящим окном за $O(1)$ на сдвиг границы, решение получает TL.

## Главные формулы и свойства
- **Неопределённость Джини и взвешенная примесь разбиения $(L, R)$:**
  $$G(S) = 1 - \sum_{k=1}^K \left(\frac{c_k}{|S|}\right)^2, \qquad G_{\text{split}}(L, R) = \frac{|L|}{N} G(L) + \frac{|R|}{N} G(R) = 1 - \frac{1}{N}\left(\frac{\sum c_{L,k}^2}{|L|} + \frac{\sum c_{R,k}^2}{|R|}\right).$$
- **Регрессионный сплит (RSS / межгрупповая дисперсия):** при сдвиге границы достаточно поддерживать `sum_L`, `sum_sq_L` и аналоги для `R`, вычисляя разбиение за $O(1)$ без пересчёта массивов!
- **CatBoost на симметричных деревьях (Oblivious Trees):** на каждом уровне глубины `depth` проверяется один и тот же предикат (до $2^{\text{depth}}$ листьев), а строковые столбцы в `cat_features` кодируются упорядоченными target statistics без лика.

## Типовые ловушки на олимпиадах
1. **$O(n^2)$ при переборе порога в дереве:** всегда предварительно сортируйте объекты по признаку и обновляйте $\sum c_{L,k}^2$ инкрементально.
2. **Одинаковые значения признака в соседних строках:** разрез нельзя проводить между двумя объектами с равным $x_i = x_{i+1}$!
3. **Забытый `cat_features` или утечка новых категорий:** в CatBoost обязательно проверяйте поведение на категориях, которых не было в `train`.

## Минимальный шаблон кода на Python
```python
import numpy as np

def best_gini_split(counts_ordered: np.ndarray, num_classes: int):
    # classes[i] отсортированы по признаку; инкрементальный расчёт за O(n)
    n = len(counts_ordered)
    right = np.bincount(counts_ordered, minlength=num_classes).astype(float)
    left = np.zeros(num_classes, dtype=float)
    sum_r2 = float(np.sum(right ** 2))
    sum_l2 = 0.0
    best_imp, best_pos = 1.0, -1
    for i in range(n - 1):
        c = counts_ordered[i]
        sum_l2 += 2.0 * left[c] + 1.0
        left[c] += 1.0
        sum_r2 += -2.0 * right[c] + 1.0
        right[c] -= 1.0
        imp = 1.0 - (sum_l2 / (i + 1) + sum_r2 / (n - 1 - i)) / n
        if imp < best_imp:
            best_imp, best_pos = imp, i + 1
    return best_pos, best_imp
```

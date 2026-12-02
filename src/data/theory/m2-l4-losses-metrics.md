# Модуль 2 · Урок 4. Функции потерь и метрики классификации

## Суть за 30 секунд
Модель оптимизирует дифференцируемый surrogate loss (`LogLoss`, `RMSE`, `MAE`), а жюри оценивает бизнес-метрику (`Macro-F1`, `PR-AUC`, `ROC-AUC`, `Weighted-F1`). Знание точного байесовского минимума каждого лосса (среднее для MSE, медиана для MAE, истинная вероятность $P(y=1\mid x)$ для LogLoss) и настройка порогов под итоговую метрику часто дают на олимпиаде больший прирост, чем смена модели.

## Главные формулы и свойства
- **Бинарная кросс-энтропия (LogLoss) с логитами $z = \ln\frac{p}{1-p}$:**
  $$\ell(y, z) = -y\ln\sigma(z) - (1-y)\ln(1-\sigma(z)) = \operatorname{softplus}(-z) + (1-y)z,$$
  где $\ln\sigma(z) = -\operatorname{logaddexp}(0, -z)$ не переполняется при больших $|z|$.
- **F1-мера и подбор порога:**
  $$F_1 = \frac{2\,\text{TP}}{2\,\text{TP} + \text{FP} + \text{FN}}.$$
  Стандартный порог $0.5$ оптимален для Accuracy, но почти всегда плох для `Macro-F1` при дисбалансе классов — порог $\tau$ нужно перебирать по OOF-вероятностям!
- **RMSE vs MAE:** $\mathbb{E}[Y\mid X]$ минимизирует MSE/RMSE, а $\operatorname{med}(Y\mid X)$ минимизирует MAE.

## Типовые ловушки на олимпиадах
1. **Переполнение в `exp(-z)` и `log(0)`:** всегда используйте `np.logaddexp(0, -z)` и отсечку вероятностей `np.clip(p, 1e-15, 1 - 1e-15)`.
2. **Обучение с `loss_function='MAE'` в GBDT:** градиент $\operatorname{sign}(\hat{y} - y)$ имеет постоянный модуль и без достаточного числа итераций/шага может проигрывать даже по самой метрике MAE модели с RMSE.
3. **Утечка при подборе порогов:** подбирайте порог для F1 строго на out-of-fold предсказаниях (а при множественных классах — вектором весов $w_c p_c$).

## Минимальный шаблон кода на Python
```python
import numpy as np
from sklearn.metrics import f1_score

def best_f1_threshold(y_true: np.ndarray, y_prob: np.ndarray, average: str = "macro"):
    thresholds = np.quantile(y_prob, np.linspace(0.05, 0.95, 91))
    scores = [f1_score(y_true, y_prob >= t, average=average) for t in thresholds]
    idx = int(np.argmax(scores))
    return float(thresholds[idx]), float(scores[idx])
```

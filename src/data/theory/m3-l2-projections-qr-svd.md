# Модуль 3 · Урок 2. Ортогональные проекции, QR, спектр и SVD/МНК

## Суть за 30 секунд
На практике решать нормальные уравнения $X^{\mathsf{T}} X \beta = X^{\mathsf{T}} y$ напрямую численно опасно (число обусловленности возводится в квадрат). Ортогональные разложения $X = QR$ и спектральное разложение симметричных матриц $A = Q \Lambda Q^{\mathsf{T}}$ решают МНК, задачи с линейными связями и жадный отбор признаков устойчиво и за один проход.

## Главные формулы и свойства
- **МНК через редуцированное QR ($D = QR$, $Q^{\mathsf{T}} Q = I$):**
  $$\hat{\beta} = R^{-1} Q^{\mathsf{T}} y, \qquad \hat{y} = Q Q^{\mathsf{T}} y.$$
- **Ближайший вектор к $r$ при линейных ограничениях $Bz = t$ ($B^{\mathsf{T}} = QR$):** поправка $z - r$ лежит в $\operatorname{row}(B) = \operatorname{col}(Q)$, откуда $z = r + Q w$ и $R^{\mathsf{T}} w = t - B r$.
- **Отношение Рэлея на подпространстве $\operatorname{col}(Q)$ ($Q^{\mathsf{T}} Q = I_r$):**
  $$\max_{x = Qu,\, \|u\|=1} x^{\mathsf{T}} A x = \lambda_{\max}(Q^{\mathsf{T}} A Q).$$
- **Степени симметричной матрицы:** $A^k x = Q \Lambda^k Q^{\mathsf{T}} x$ вычисляется без перемножения матриц $A$ при разных $k$.

## Типовые ловушки на олимпиадах
1. **Забытая константа при денормализации линейной регрессии:** если признаки центрированы/нормированы $\tilde{x}_j = (x_j - \mu_j)/\sigma_j$, то $w_j = \tilde{w}_j / \sigma_j$, а сдвиг пересчитывается в $b = \tilde{b} - \sum_j \tilde{w}_j \mu_j / \sigma_j$.
2. **`np.linalg.eigh` vs `eig`:** для симметричной матрицы всегда берите `eigh` (вещественные упорядоченные $\lambda_0 \le \dots \le \lambda_{r-1}$); максимум находится в последнем столбце `vecs[:, -1]`, а **не** по $|\lambda|$.
3. **Зависимость от масштаба при отборе признаков:** вклад нового признака $f_j$ определяется углом между остатком $r$ и ортогональной составляющей $f_{j,\perp} = f_j - Q(Q^{\mathsf{T}} f_j)$, делённым на $\|f_{j,\perp}\|$.

## Минимальный шаблон кода на Python
```python
import numpy as np

def qr_ols_and_best_subspace(X: np.ndarray, y: np.ndarray, A_sym: np.ndarray, Q_sub: np.ndarray):
    # 1. МНК через QR без вычисления X^T X
    Q, R = np.linalg.qr(X, mode="reduced")
    beta = np.linalg.solve(R, Q.T @ y)
    # 2. Максимум x^T A x на col(Q_sub)
    vals, vecs = np.linalg.eigh(Q_sub.T @ A_sym @ Q_sub)
    best_x = Q_sub @ vecs[:, -1]
    return beta, best_x, float(vals[-1])
```

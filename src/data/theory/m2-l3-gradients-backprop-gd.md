# Модуль 2 · Урок 3. Дифференциал, матрица Якоби, градиенты и спуск

## Суть за 30 секунд
Градиентный спуск и backpropagation — это систематическое применение правила дифференциала $d L = \langle \nabla_W L, dW \rangle_F = \operatorname{tr}((\nabla_W L)^{\mathsf{T}} dW)$. Умение вычислять матричные градиенты аналитически за $O(\text{size}(X))$, выбирать точный шаг (line search) и видеть геометрию многозадачного спуска экономит порядки времени и памяти в ML-кодинге.

## Главные формулы и свойства
- **Матричный градиент $L(W) = \frac{1}{N}\|BWX - Y\|_F^2$:**
  $$dL = \frac{2}{N}\operatorname{tr}(E^{\mathsf{T}} B \, dW \, X) = \operatorname{tr}\!\left(\left(\frac{2}{N} B^{\mathsf{T}} E X^{\mathsf{T}}\right)^{\mathsf{T}} dW\right) \implies \nabla_W L = \frac{2}{N} B^{\mathsf{T}}(BWX - Y) X^{\mathsf{T}}.$$
- **Точный line search для МНК $L(\theta) = \|A\theta - y\|^2$:** спуск вдоль $g = 2A^{\mathsf{T}}(A\theta - y)$ даёт минимум при $\eta^* = \frac{\|g\|^2}{2\|Ag\|^2}$ (при $Ag \ne 0$).
- **Неявная регуляризация GD:** для $L(\theta) = \frac{1}{2}\|A\theta - y\|^2$ и $\theta_0 = 0$ все градиенты лежат в $\operatorname{row}(A) = (\ker A)^\perp$, поэтому GD сходится к решению $A\theta = y$ **минимальной евклидовой нормы**.
- **Теорема Эйлера (масштабная инвариантность):** если $f(tx) = f(x)$ для всех $t > 0$, то $\langle \nabla f(x), x \rangle = 0$, поэтому шаг $x - \eta \nabla f(x)$ ортогонален $x$ и строго не уменьшает $\|x\|^2$.

## Типовые ловушки на олимпиадах
1. **Забытое усреднение $1/N$ или множитель $2$** при переходе от суммы квадратов к `1/2 ||...||^2`.
2. **Атака восстановления примера по градиенту:** в одном объекте $(x, y)$ линейной модели $g = c x$, где $c = \partial L / \partial b$, так что вход утекает напрямую как $x = g / c$!
3. **Квадратичные ошибки $O(N^2)$ при парных разностях:** $\sum_{i<j}(e_i - e_j)^2 = N\sum_i (e_i - \bar{e})^2$ считается за $O(Nd)$ центрированием, без матрицы $N \times N$.

## Минимальный шаблон кода на Python
```python
import numpy as np

def pairwise_loss_and_grad(X: np.ndarray, y: np.ndarray, theta: np.ndarray):
    # X: (d, N), y: (N,), theta: (d,) — сложность O(N * d) без N x N
    N = X.shape[1]
    e = theta @ X - y
    e_centered = e - e.mean()
    loss = float(N * np.dot(e_centered, e_centered))
    grad = 2.0 * N * (X @ e_centered)
    return loss, grad
```

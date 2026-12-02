# Модуль 6 · Урок 2. Эмбеддинги слов/текстов и семантический матчинг

## Суть за 30 секунд
Когда в запросе и документе разные слова с близким смыслом (синонимы, перефразировки), разреженный TF-IDF даёт косинус $0$. Плотные векторы — от классического **Word2Vec (Skip-gram + negative sampling)** до предобученных sentence-энкодеров (`all-MiniLM-L6-v2`) — отображают смысл в геометрию косинусов, а комбинация sparse + dense признаков часто побеждает оба метода по отдельности.

## Главные формулы и свойства
- **Градиент Skip-gram с negative sampling (логистическая потеря для пары $(u, v)$ с меткой $y \in \{0, 1\}$):**
  $$q = \sigma(u^{\mathsf{T}} v), \qquad \ell = -y\ln q - (1-y)\ln(1-q), \qquad u_{\text{new}} = u + \eta(y - q)v, \quad v_{\text{new}} = v + \eta(y - q)u.$$
- **Проекция шага на единичную сферу** для потерь $1 - \cos(u, v)$: градиент по $u$ при $\|u\|=\|v\|=1$ равен касательной компоненте $v - (u^{\mathsf{T}} v)u$ с последующей перенормировкой $u \leftarrow u / \|u\|_2$.

## Типовые ловушки на олимпиадах
1. **Усреднение эмбеддингов без нормализации:** длинные тексты с частыми стоп-словами размывают средний вектор; для классификации нормируйте матрицу эмбеддингов (`normalize(E)`) и пробуйте конкатенацию с TF-IDF.
2. **Порядок обновления в Skip-gram:** оба обновления ($u$ и $v$) считаются от **исходных** значений до изменения любого из них!
3. **Забытый `attention_mask` при пулинге токенов:** при извлечении эмбеддингов из трансформеров нельзя усреднять `[PAD]`-токены.

## Минимальный шаблон кода на Python
```python
import numpy as np
from scipy.special import expit
from sklearn.preprocessing import normalize

def skipgram_step(u: np.ndarray, v: np.ndarray, label: int, lr: float = 0.05):
    q = float(expit(u @ v))
    grad_coeff = lr * (label - q)
    return u + grad_coeff * v, v + grad_coeff * u

def cosine_matrix(A: np.ndarray, B: np.ndarray) -> np.ndarray:
    return normalize(A) @ normalize(B).T
```

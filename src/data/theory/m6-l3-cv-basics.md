# Модуль 6 · Урок 3. Компьютерное зрение: детекция, сегментация и Domain Shift

## Суть за 30 секунд
В олимпиадных задачах по CV побеждают три вещи: понимание архитектуры базового бэкбона (ResNet + FPN, CLIP/DINO эмбеддинги), корректная функция потерь для дисбаланса фона и рамок (**Focal Loss** + **GIoU Loss**), а также проверка ограничений инференса (`pre_topk`, `max_dets`, Soft-NMS) — особенно при сдвиге домена (`shift`), где плотность объектов выше.

## Главные формулы и свойства
- **Sigmoid Focal Loss** (уменьшает вес лёгких негативов фона):
  $$\operatorname{FL}(z, y) = -\alpha_t (1 - p_t)^\gamma \ln(p_t), \quad p_t = \sigma(z)^y (1-\sigma(z))^{1-y}, \quad \alpha_t = \alpha y + (1-\alpha)(1-y).$$
- **Generalized IoU (GIoU):** пусть $C$ — наименьший охватывающий прямоугольник для $A$ и $B$, тогда
  $$\operatorname{GIoU}(A, B) = \operatorname{IoU}(A, B) - \frac{|C \setminus (A \cup B)|}{|C|}, \qquad \mathcal{L}_{\text{GIoU}} = 1 - \operatorname{GIoU}(A, B).$$
- **Параметризация якорей $(a_x, a_y, a_w, a_h)$:** смещения $(d_x, d_y, d_w, d_h)$ кодируют центр $(g_x - a_x)/a_w$ и масштаб $\ln(g_w / a_w)$.

## Типовые ловушки на олимпиадах
1. **Забытый пересчёт координат bbox при аугментациях:** при горизонтальном флипе кадра ширины $S$ координаты $(x_1, x_2)$ переходят в $(S - x_2, S - x_1)$.
2. **Обрезание кандидатов на инференсе (`max_dets=100`):** в плотных сценах реальных товаров >150, и жёсткий лимит режет полноту на `shift` без переобучения модели!
3. **Замороженный BatchNorm при fine-tuning / опечатке размеров:** если основа заморожена (`freeze=True`), переводите её в `.eval()`, чтобы `running_mean/var` не портились.

## Минимальный шаблон кода на Python
```python
import torch
import torch.nn.functional as F

def focal_loss(logits: torch.Tensor, target: torch.Tensor, alpha: float = 0.25, gamma: float = 2.0):
    bce = F.binary_cross_entropy_with_logits(logits, target, reduction="none")
    p_t = torch.exp(-bce)
    alpha_t = alpha * target + (1.0 - alpha) * (1.0 - target)
    return alpha_t * ((1.0 - p_t) ** gamma) * bce
```

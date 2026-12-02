# Модуль 6 · Урок 1. Токенизация, Bag-of-Words, TF-IDF и биграммный Байес

## Суть за 30 секунд
Для 70% олимпиадных задач по текстам не нужны тяжёлые трансформеры — идеально настроенный `TfidfVectorizer` (слова + символьные `char_wb` n-граммы) поверх `LogisticRegression`, `LinearSVC` или `RidgeClassifier` даёт сильный бейзлайн за секунды. Главное — выбрать правильную гранулярность токенов и частотную фильтрацию (`min_df`, `sublinear_tf`).

## Главные формулы и свойства
- **TF-IDF с L2-нормировкой (по умолчанию в sklearn):**
  $$\text{tfidf}(t, d) = \operatorname{tf}(t, d) \cdot \left(\ln\frac{1 + N}{1 + \operatorname{df}(t)} + 1\right), \qquad v_d \leftarrow \frac{v_d}{\|v_d\|_2}.$$
  После L2-нормировки **скалярное произведение равно косинусному сходству**: $\cos(u, v) = u^{\mathsf{T}} v$.
- **Бернулли / мультиномиальный Наивный Байес со сглаживанием Лапласа $\alpha$:**
  $$\ln P(y\mid x) = \ln P(y) + \sum_{w \in V} \left[x_w \ln p_{w|y} + (1 - x_w) \ln(1 - p_{w|y})\right] + \text{const}.$$

## Типовые ловушки на олимпиадах
1. **Переполнение или `log(0)` в Наивном Байесе:** при реализации с нуля (задача «Нули Бера») вычисляйте логарифмы вероятностей с аддитивным сглаживанием Лапласа $+\alpha$ и применяйте `log-sum-exp`.
2. **Опечатки и морфология ломают словесный TF-IDF:** при нечётком поиске («радиограммы», маркетплейс) добавляйте `analyzer="char_wb", ngram_range=(3, 5)`.
3. **Стандартный список стоп-слов удаляет отрицания (`not`, `no`):** в задачах анализа тональности задавайте стоп-слова аккуратно или не отрезайте служебные слова.
4. **Недостаточный `min_df`:** уникальные коды и редкий мусор раздувают словарь в разы без прироста качества.

## Минимальный шаблон кода на Python
```python
from scipy.sparse import hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

def fit_tfidf_word_char(train_texts, y_train, test_texts):
    w_vec = TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True)
    c_vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), min_df=3, sublinear_tf=True)
    X_tr = hstack([w_vec.fit_transform(train_texts), c_vec.fit_transform(train_texts)])
    X_te = hstack([w_vec.transform(test_texts), c_vec.transform(test_texts)])
    clf = LogisticRegression(C=2.0, max_iter=1000).fit(X_tr, y_train)
    return clf.predict_proba(X_te)
```

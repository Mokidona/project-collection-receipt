import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import RecipeCard from '../components/RecipeCard.jsx';

const PAGE_SIZES = [6, 12, 24];

export default function RecipeList() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState([]);
  const [q, setQ] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [mine, setMine] = useState(false);
  const [timeFilter, setTimeFilter] = useState('');
  const [servingsFilter, setServingsFilter] = useState('');
  const [sort, setSort] = useState('newest');
  const [limit, setLimit] = useState(PAGE_SIZES[0]);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load(overrides = {}) {
    const query = overrides.q ?? q;
    const ings = overrides.ingredients ?? ingredients;
    const onlyMine = overrides.mine ?? mine;
    const currentTime = overrides.timeFilter ?? timeFilter;
    const currentServings = overrides.servingsFilter ?? servingsFilter;
    const currentSort = overrides.sort ?? sort;
    const currentLimit = overrides.limit ?? limit;
    const currentPage = overrides.page ?? 1;

    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (ings.trim()) params.set('ingredients', ings.trim());
    if (onlyMine) params.set('mine', '1');
    if (currentTime === '60+') params.set('minTime', '60');
    else if (currentTime) params.set('maxTime', currentTime);
    if (currentServings === '1-2') {
      params.set('minServings', '1');
      params.set('maxServings', '2');
    } else if (currentServings === '3-4') {
      params.set('minServings', '3');
      params.set('maxServings', '4');
    } else if (currentServings === '5+') {
      params.set('minServings', '5');
    }
    params.set('sort', currentSort);
    params.set('limit', currentLimit);
    params.set('page', currentPage);

    setLoading(true);
    setError('');
    try {
      const data = await api.get(`/api/recipes?${params.toString()}`);
      setRecipes(data.items);
      setMeta({ total: data.total, page: data.page, pages: data.pages });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load({ page: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  function submit(event) {
    event.preventDefault();
    load({ page: 1 });
  }

  function reset() {
    setQ('');
    setIngredients('');
    setMine(false);
    setTimeFilter('');
    setServingsFilter('');
    setSort('newest');
    load({
      q: '',
      ingredients: '',
      mine: false,
      timeFilter: '',
      servingsFilter: '',
      sort: 'newest',
      page: 1,
    });
  }

  function changeTime(event) {
    setTimeFilter(event.target.value);
    load({ timeFilter: event.target.value, page: 1 });
  }

  function changeServings(event) {
    setServingsFilter(event.target.value);
    load({ servingsFilter: event.target.value, page: 1 });
  }

  function changeSort(event) {
    setSort(event.target.value);
    load({ sort: event.target.value, page: 1 });
  }

  function changeLimit(event) {
    setLimit(Number(event.target.value));
    load({ limit: Number(event.target.value), page: 1 });
  }

  function goToPage(page) {
    load({ page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function toggleFavorite(recipe) {
    try {
      if (recipe.isFavorite) await api.del(`/api/favorites/${recipe.id}`);
      else await api.post(`/api/favorites/${recipe.id}`);
      setRecipes((items) =>
        items.map((item) =>
          item.id === recipe.id ? { ...item, isFavorite: !item.isFavorite } : item,
        ),
      );
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container">
      <section className="hero">
        <h1>Сборник рецептов</h1>
        <p className="muted">Найдите блюдо по названию или по продуктам, которые есть дома.</p>
      </section>

      <form className="search-panel" onSubmit={submit}>
        <label className="field">
          <span>Название или описание</span>
          <input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Например, суп"
          />
        </label>
        <label className="field">
          <span>Ингредиенты (через запятую)</span>
          <input
            value={ingredients}
            onChange={(event) => setIngredients(event.target.value)}
            placeholder="молоко, яйца, мука"
          />
        </label>
        <div className="search-actions">
          <button type="submit" className="btn btn-primary">Найти</button>
          <button type="button" className="btn btn-ghost" onClick={reset}>Сбросить</button>
        </div>
        <div className="filter-row">
          <label className="inline-field">
            <span>Время</span>
            <select value={timeFilter} onChange={changeTime} aria-label="Время приготовления">
              <option value="">Любое</option>
              <option value="15">До 15 мин</option>
              <option value="30">До 30 мин</option>
              <option value="60">До 60 мин</option>
              <option value="60+">60 мин и больше</option>
            </select>
          </label>
          <label className="inline-field">
            <span>Порции</span>
            <select value={servingsFilter} onChange={changeServings} aria-label="Количество порций">
              <option value="">Любое</option>
              <option value="1-2">1–2</option>
              <option value="3-4">3–4</option>
              <option value="5+">5 и больше</option>
            </select>
          </label>
        </div>
        {user && (
          <label className="checkbox">
            <input
              type="checkbox"
              checked={mine}
              onChange={(event) => setMine(event.target.checked)}
            />
            Только мои рецепты
          </label>
        )}
      </form>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <div className="list-toolbar">
        <span className="result-count">Найдено: {meta.total}</span>
        <div className="toolbar-fields">
          <label className="inline-field">
            <span>Сортировка</span>
            <select value={sort} onChange={changeSort}>
              <option value="newest">Сначала новые</option>
              <option value="oldest">Сначала старые</option>
              <option value="time_asc">Время: по возрастанию</option>
              <option value="time_desc">Время: по убыванию</option>
              <option value="title">По названию</option>
            </select>
          </label>
          <label className="inline-field">
            <span>На странице</span>
            <select value={limit} onChange={changeLimit}>
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {loading ? (
        <p className="muted">Загрузка рецептов...</p>
      ) : recipes.length === 0 ? (
        <div className="empty">
          <p>Рецепты не найдены.</p>
          <p className="muted">Попробуйте изменить запрос или добавить свой рецепт.</p>
        </div>
      ) : (
        <>
          <div className="grid">
            {recipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} onToggleFavorite={toggleFavorite} />
            ))}
          </div>

          {meta.pages > 1 && (
            <nav className="pagination" aria-label="Страницы">
              <button
                type="button"
                className="btn btn-small"
                disabled={meta.page <= 1}
                onClick={() => goToPage(meta.page - 1)}
              >
                Назад
              </button>
              <span className="page-info">Страница {meta.page} из {meta.pages}</span>
              <button
                type="button"
                className="btn btn-small"
                disabled={meta.page >= meta.pages}
                onClick={() => goToPage(meta.page + 1)}
              >
                Вперёд
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

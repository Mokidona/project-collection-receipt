import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import Heart from '../components/Heart.jsx';

export default function RecipeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get(`/api/recipes/${id}`)
      .then((data) => setRecipe(data.recipe))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function toggleFavorite() {
    try {
      if (recipe.isFavorite) await api.del(`/api/favorites/${recipe.id}`);
      else await api.post(`/api/favorites/${recipe.id}`);
      setRecipe({ ...recipe, isFavorite: !recipe.isFavorite });
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove() {
    if (!window.confirm('Удалить рецепт? Это действие нельзя отменить.')) return;
    try {
      await api.del(`/api/recipes/${recipe.id}`);
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <div className="container">
        <p className="muted">Загрузка...</p>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="container">
        <div className="alert alert-error" role="alert">{error || 'Рецепт не найден'}</div>
        <Link className="btn" to="/">К списку рецептов</Link>
      </div>
    );
  }

  const canEdit = Boolean(user) && (user.id === recipe.author.id || user.role === 'admin');
  const steps = recipe.instructions
    .split('\n')
    .map((step) => step.trim().replace(/^\d+[.)]\s*/, ''))
    .filter(Boolean);
  const meta = [
    `Автор: ${recipe.author.name}`,
    recipe.cookingTime ? `${recipe.cookingTime} мин` : null,
    recipe.servings ? `${recipe.servings} порц.` : null,
  ].filter(Boolean);

  return (
    <div className="container">
      <Link to="/" className="back-link">← Все рецепты</Link>
      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <article className={`detail${recipe.image ? '' : ' no-image'}`}>
        {recipe.image && (
          <div className="detail-media">
            <img src={recipe.image} alt={recipe.title} />
          </div>
        )}
        <div className="detail-info">
          <h1>{recipe.title}</h1>
          <p className="meta">{meta.join(' · ')}</p>
          {recipe.description && <p className="detail-desc">{recipe.description}</p>}

          <div className="detail-actions">
            {user && (
              <button type="button" className="btn" onClick={toggleFavorite}>
                <Heart filled={recipe.isFavorite} />
                {recipe.isFavorite ? 'В избранном' : 'В избранное'}
              </button>
            )}
            {canEdit && (
              <>
                <Link className="btn" to={`/recipes/${recipe.id}/edit`}>Редактировать</Link>
                <button type="button" className="btn btn-danger" onClick={remove}>Удалить</button>
              </>
            )}
          </div>
        </div>
      </article>

      <div className="detail-columns">
        <section>
          <h2>Ингредиенты</h2>
          <ul className="ingredient-list">
            {recipe.ingredients.map((item) => (
              <li key={item.id}>
                <span>{item.name}</span>
                <span className="amount">{item.amount || '—'}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Приготовление</h2>
          <ol className="steps">
            {steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

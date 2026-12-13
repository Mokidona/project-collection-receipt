import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import RecipeCard from '../components/RecipeCard.jsx';

export default function Favorites() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/api/favorites')
      .then((data) => setItems(data.items))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function toggleFavorite(recipe) {
    try {
      await api.del(`/api/favorites/${recipe.id}`);
      setItems((list) => list.filter((item) => item.id !== recipe.id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container">
      <h1>Избранное</h1>
      <p className="muted">Рецепты, которые вы сохранили.</p>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {loading ? (
        <p className="muted">Загрузка...</p>
      ) : items.length === 0 ? (
        <div className="empty">
          <p>В избранном пока пусто.</p>
          <Link className="btn btn-primary" to="/">Найти рецепты</Link>
        </div>
      ) : (
        <div className="grid">
          {items.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} onToggleFavorite={toggleFavorite} />
          ))}
        </div>
      )}
    </div>
  );
}

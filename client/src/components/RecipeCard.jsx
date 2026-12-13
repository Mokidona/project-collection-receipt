import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import Heart from './Heart.jsx';

export default function RecipeCard({ recipe, onToggleFavorite }) {
  const { user } = useAuth();
  const names = recipe.ingredients?.map((item) => item.name) ?? [];
  const meta = [
    recipe.cookingTime ? `${recipe.cookingTime} мин` : null,
    recipe.servings ? `${recipe.servings} порц.` : null,
    recipe.author.name,
  ].filter(Boolean);

  return (
    <article className="card">
      {recipe.image && (
        <div className="card-media">
          <img src={recipe.image} alt={recipe.title} loading="lazy" />
        </div>
      )}
      <div className="card-body">
        <div className="card-title-row">
          <h3>
            <Link to={`/recipes/${recipe.id}`}>{recipe.title}</Link>
          </h3>
          {user && (
            <button
              type="button"
              className={`fav-btn${recipe.isFavorite ? ' active' : ''}`}
              onClick={() => onToggleFavorite(recipe)}
              aria-label={recipe.isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}
              title={recipe.isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}
            >
              <Heart filled={recipe.isFavorite} />
            </button>
          )}
        </div>
        <p className="card-desc">{recipe.description}</p>
        <p className="meta">{meta.join(' · ')}</p>
        {names.length > 0 && (
          <p className="card-ingredients">
            {names.slice(0, 4).join(' · ')}
            {names.length > 4 ? ` +${names.length - 4}` : ''}
          </p>
        )}
      </div>
    </article>
  );
}

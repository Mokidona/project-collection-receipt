import { Router } from 'express';
import { db } from '../db.js';
import { authRequired } from '../auth.js';

export const favoritesRouter = Router();

favoritesRouter.use(authRequired);

favoritesRouter.get('/', (req, res) => {
  const rows = db
    .prepare(
      `SELECT r.*, u.name AS author_name, 1 AS is_favorite
       FROM favorites f
       JOIN recipes r ON r.id = f.recipe_id
       JOIN users u ON u.id = r.author_id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC`,
    )
    .all(req.user.id);

  const items = rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    instructions: row.instructions,
    cookingTime: row.cooking_time,
    servings: row.servings,
    image: row.image,
    createdAt: row.created_at,
    author: { id: row.author_id, name: row.author_name },
    isFavorite: true,
    ingredients: db
      .prepare(
        `SELECT i.id, i.name, ri.amount
         FROM recipe_ingredients ri
         JOIN ingredients i ON i.id = ri.ingredient_id
         WHERE ri.recipe_id = ?
         ORDER BY i.name`,
      )
      .all(row.id),
  }));

  res.json({ items, total: items.length });
});

favoritesRouter.post('/:recipeId', (req, res) => {
  const recipeId = Number(req.params.recipeId);
  const recipe = db.prepare('SELECT id FROM recipes WHERE id = ?').get(recipeId);
  if (!recipe) return res.status(404).json({ error: 'Рецепт не найден' });

  db.prepare('INSERT OR IGNORE INTO favorites (user_id, recipe_id) VALUES (?, ?)').run(
    req.user.id,
    recipeId,
  );
  res.status(201).json({ favorite: true });
});

favoritesRouter.delete('/:recipeId', (req, res) => {
  db.prepare('DELETE FROM favorites WHERE user_id = ? AND recipe_id = ?').run(
    req.user.id,
    Number(req.params.recipeId),
  );
  res.json({ favorite: false });
});
